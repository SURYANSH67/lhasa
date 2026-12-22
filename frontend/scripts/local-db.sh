#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
umask 077
dir="$PWD/.local-mysql"
mkdir -p "$dir"
args=(--no-defaults --datadir="$dir/data" --socket="$dir/mysql.sock" --pid-file="$dir/mysql.pid" --log-error="$dir/mysql.log" --mysqlx=OFF --secure-file-priv=NULL --bind-address=127.0.0.1 --port=33316 --default-time-zone=+00:00)
case "${1:-start}" in
start)
  if [ ! -d "$dir/data" ]; then
    if grep -qs '^MYSQL_URL=' .env.local; then echo "Existing MYSQL_URL found, leaving unchanged"; exit 1; fi
    secret=$(openssl rand -hex 24)
    admin=$(openssl rand -hex 24)
    printf '[client]\nuser=root\npassword=%s\nsocket="%s/mysql.sock"\n' "$admin" "$dir" > "$dir/admin.cnf"
    cat > "$dir/bootstrap.sql" <<SQL
ALTER USER 'root'@'localhost' IDENTIFIED BY '$admin';
CREATE DATABASE lhasa_dev CHARACTER SET utf8mb4;
CREATE USER 'lhasa_app'@'127.0.0.1' IDENTIFIED BY '$secret';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, REFERENCES, INDEX ON lhasa_dev.* TO 'lhasa_app'@'127.0.0.1';
SQL
    mysqld "${args[@]}" --initialize-insecure
    public_key=$(node -p "encodeURIComponent(require('fs').readFileSync('.local-mysql/data/public_key.pem','utf8'))")
    printf 'MYSQL_URL=mysql://lhasa_app:%s@127.0.0.1:33316/lhasa_dev?serverPublicKey=%s\n' "$secret" "$public_key" > "$dir/app.env"
  fi
  if [ -f "$dir/bootstrap.sql" ]; then
    mysqld "${args[@]}" --daemonize --init-file="$dir/bootstrap.sql"
    mysql --defaults-file="$dir/admin.cnf" -e 'USE lhasa_dev'
    mv "$dir/bootstrap.sql" "$dir/initialized.sql"
    printf '\n' >> .env.local
    cat "$dir/app.env" >> .env.local
  elif ! mysqladmin --defaults-file="$dir/admin.cnf" ping >/dev/null 2>&1; then
    mysqld "${args[@]}" --daemonize
  fi
  ;;
stop) mysqladmin --defaults-file="$dir/admin.cnf" shutdown ;;
*) exit 2 ;;
esac
