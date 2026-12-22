"""Local Mac snapshot and isolated recovery drill. Never imports into lhasa_dev."""
import argparse
import datetime as dt
import fcntl
import gzip
import hashlib
import json
import os
from pathlib import Path
import secrets
import shutil
import sqlite3
import subprocess
import tempfile

os.umask(0o077)
ROOT = Path(__file__).resolve().parents[1]
MYSQL = ROOT / '.local-mysql'
STORE = ROOT / '.local-backups'
SOURCES = {'floorplans': ROOT.parent / 'backend/private_storage', 'legacy': ROOT / '.private-vastu'}
AUTH = [f'--defaults-file={MYSQL}/admin.cnf', '--protocol=SOCKET', f'--socket={MYSQL}/mysql.sock']
TRANSIENT = ['lhasa_staff_sessions', 'lhasa_estimate_otp', 'lhasa_otp_limits', 'lhasa_enquiry_limits']
DB = 'lhasa_dev'


def sql(query, database=DB):
    return subprocess.check_output(['mysql', *AUTH, '-BN', database, '-e', query], text=True).splitlines()


def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024*1024), b''):
            h.update(chunk)
    return h.hexdigest()


def manifest(folder):
    return {str(p.relative_to(folder)): digest(p) for p in folder.rglob('*')
            if p.is_file() and p != folder / 'manifest.json'}


def copy_plans(folder):
    for label, source in SOURCES.items():
        if source.is_symlink():
            raise RuntimeError('Private storage root must not be a symlink')
        for path in source.rglob('*'):
            if path.is_symlink():
                raise RuntimeError('Unexpected link in private storage')
            if not path.is_file() or path.name.endswith(('-wal','-shm','-journal')):
                continue
            dest = folder / label / path.relative_to(source)
            dest.parent.mkdir(parents=True, exist_ok=True)
            if path.suffix in ('.sqlite3','.sqlite','.db'):
                src = sqlite3.connect(path.as_uri()+'?mode=ro', uri=True)
                target = sqlite3.connect(dest)
                try:
                    src.backup(target)
                finally:
                    src.close()
                    target.close()
            else:
                shutil.copyfile(path, dest)
                if digest(path) != digest(dest):
                    raise RuntimeError('Upload changed during backup. Retry.')


def snapshot():
    tables = sql('SHOW TABLES')
    if 'lhasa_leads' not in tables:
        raise RuntimeError('Local CRM schema is missing')
    name = dt.datetime.now(dt.timezone.utc).strftime('snapshot-%Y%m%d-%H%M%S-%f')
    with tempfile.TemporaryDirectory(dir=STORE) as tmp:
        folder = Path(tmp)
        base = ['mysqldump', *AUTH, '--single-transaction','--quick','--no-tablespaces',
                '--set-gtid-purged=OFF','--hex-blob','--skip-triggers','--skip-add-drop-table']
        omitted = [t for t in TRANSIENT if t in tables]
        with gzip.open(folder/'database.sql.gz','wb') as archive:
            commands = [[*(f'--ignore-table={DB}.{t}' for t in omitted), DB]]
            if omitted:
                commands.append(['--no-data',DB,*omitted])
            for args in commands:
                with subprocess.Popen(base+args, stdout=subprocess.PIPE) as proc:
                    shutil.copyfileobj(proc.stdout, archive)
                    if proc.wait():
                        raise RuntimeError('Database export failed')
        copy_plans(folder)
        (folder/'tables.json').write_text(json.dumps(tables))
        (folder/'manifest.json').write_text(json.dumps(manifest(folder),sort_keys=True))
        # Publish only after the isolated restore succeeds.
        verify(folder, name)
        folder.rename(STORE/name)
    print('Created',name,flush=True)


def intact(folder):
    if folder.is_symlink() or any(p.is_symlink() for p in folder.rglob('*')):
        return False
    try:
        expected = json.loads((folder/'manifest.json').read_text())
        return (isinstance(expected, dict) and {'database.sql.gz', 'tables.json'} <= expected.keys()
                and expected == manifest(folder))
    except (OSError, ValueError):
        return False


def verify(folder, name=None):
    if not intact(folder):
        raise RuntimeError('Snapshot integrity check failed')
    expected = json.loads((folder/'tables.json').read_text())
    scratch = 'lhasa_drill_'+secrets.token_hex(10)
    sql('CREATE DATABASE '+scratch+' CHARACTER SET utf8mb4')
    try:
        with gzip.open(folder/'database.sql.gz','rb') as source:
            with subprocess.Popen(['mysql',*AUTH,'--binary-mode','--local-infile=0',scratch],stdin=subprocess.PIPE) as proc:
                shutil.copyfileobj(source,proc.stdin)
                proc.stdin.close()
                if proc.wait():
                    raise RuntimeError('Import failed')
        if sorted(sql('SHOW TABLES',scratch)) != sorted(expected):
            raise RuntimeError('Incomplete schema')
        for table in TRANSIENT:
            if table in expected and sql('SELECT COUNT(*) FROM '+table,scratch)!=['0']:
                raise RuntimeError('Unexpected active credentials')
        if sql('SELECT COUNT(*) FROM lhasa_leads l LEFT JOIN lhasa_customers c ON c.id=l.customer_id WHERE c.id IS NULL',scratch)!=['0']:
            raise RuntimeError('Orphan leads')
        plans = 0
        if 'lhasa_vc_bookings' in expected:
            plans, invalid = map(int, sql('''SELECT COUNT(*), COUNT(IF(
                plan IS NULL OR OCTET_LENGTH(plan) NOT BETWEEN 1 AND 5242880 OR
                NOT ((plan_mime='application/pdf' AND LEFT(plan,5)='%PDF-') OR
                     (plan_mime='image/png' AND HEX(LEFT(plan,8))='89504E470D0A1A0A') OR
                     (plan_mime='image/jpeg' AND HEX(LEFT(plan,3))='FFD8FF')),1,NULL))
                FROM lhasa_vc_bookings WHERE plan_name<>'' OR OCTET_LENGTH(plan)>0''',scratch)[0].split())
            if invalid:
                raise RuntimeError('Restored booking has missing or inconsistent floor-plan data')
        count=0
        with tempfile.TemporaryDirectory(dir=STORE) as tmp:
            for label in SOURCES:
                if not (folder/label).exists():
                    continue
                dest=Path(tmp)/label
                shutil.copytree(folder/label,dest)
                if manifest(dest)!=manifest(folder/label):
                    raise RuntimeError('File restore failed')
                for path in dest.rglob('*'):
                    if path.suffix in ('.sqlite3','.sqlite','.db'):
                        db=sqlite3.connect(path)
                        try:
                            if db.execute('PRAGMA integrity_check').fetchone()!=('ok',):
                                raise RuntimeError('SQLite integrity check failed')
                        finally:
                            db.close()
                    count+=int(path.is_file())
        print('Verified',name or folder.name,len(expected),'tables,',plans,'booking plans and',count,'private files',flush=True)
    finally:
        sql('DROP DATABASE '+scratch)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('action',choices=['backup','daily','verify'])
    action=parser.parse_args().action
    if STORE.is_symlink():
        raise RuntimeError('Invalid backup directory')
    STORE.mkdir(exist_ok=True,mode=0o700)
    with (STORE/'.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        snapshots=sorted(STORE.glob('snapshot-*'))
        if action=='verify':
            if not snapshots:
                raise RuntimeError('No snapshots available')
            verify(snapshots[-1])
        elif action=='backup' or not snapshots or dt.datetime.now().timestamp()-snapshots[-1].stat().st_mtime>=86400 or not intact(snapshots[-1]):
            snapshot()
        else:
            print('A recent snapshot already exists')
