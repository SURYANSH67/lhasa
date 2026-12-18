import mysql, { Pool } from 'mysql2/promise';
import { VastuReport } from '@/lib/vastu';

declare global { var lhasaVastuPool: Pool | undefined; var lhasaVastuSchemaReady: Promise<void> | undefined; }

export function getVastuPool(): Pool {
  const uri = process.env.MYSQL_URL;
  if (!uri) throw new Error('MYSQL_URL is not configured on the server.');
  if (!globalThis.lhasaVastuPool) globalThis.lhasaVastuPool = mysql.createPool(uri);
  return globalThis.lhasaVastuPool;
}

export async function ensureVastuSchema() {
  if (!globalThis.lhasaVastuSchemaReady) globalThis.lhasaVastuSchemaReady = (async () => {
    const pool = getVastuPool();
    await pool.execute(`CREATE TABLE IF NOT EXISTS lhasa_vastu_leads (
      id VARCHAR(48) PRIMARY KEY, name VARCHAR(160) NOT NULL, phone VARCHAR(40) NOT NULL,
      city VARCHAR(120) NOT NULL DEFAULT '', created_at DATETIME(3) NOT NULL,
      INDEX idx_vastu_leads_phone (phone)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    await pool.execute(`CREATE TABLE IF NOT EXISTS lhasa_vastu_reports (
      id VARCHAR(72) PRIMARY KEY, lead_id VARCHAR(48) NOT NULL, client_name VARCHAR(160) NOT NULL,
      phone VARCHAR(40) NOT NULL, city VARCHAR(120) NOT NULL DEFAULT '', plan_name VARCHAR(255) NOT NULL,
      plan_mime VARCHAR(80) NOT NULL, plan_blob LONGBLOB NOT NULL, north VARCHAR(12) NOT NULL,
      entrance VARCHAR(24) NOT NULL, rooms_json JSON NOT NULL, score TINYINT UNSIGNED NULL,
      score_basis TEXT NOT NULL, findings_json JSON NOT NULL, ai_text TEXT NULL, ai_created_at DATETIME(3) NULL,
      ai_error VARCHAR(300) NULL, status VARCHAR(64) NOT NULL DEFAULT 'Awaiting architect review',
      architect_notes TEXT NULL, created_at DATETIME(3) NOT NULL,
      INDEX idx_vastu_reports_lead (lead_id), INDEX idx_vastu_reports_created (created_at),
      CONSTRAINT fk_vastu_report_lead FOREIGN KEY (lead_id) REFERENCES lhasa_vastu_leads(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  })().catch(error=>{globalThis.lhasaVastuSchemaReady=undefined;throw error});
  return globalThis.lhasaVastuSchemaReady;
}

export function rowToVastuReport(row: Record<string, unknown>): VastuReport {
  const roomsJson = typeof row.rooms_json === 'string' ? JSON.parse(row.rooms_json) : row.rooms_json;
  const rooms = roomsJson && typeof roomsJson === 'object' && 'directions' in roomsJson ? roomsJson.directions : roomsJson;
  const roomSizes = roomsJson && typeof roomsJson === 'object' && 'sizes' in roomsJson ? roomsJson.sizes : undefined;
  const interiorDesign = roomsJson && typeof roomsJson === 'object' && 'interiorDesign' in roomsJson ? roomsJson.interiorDesign : undefined;
  const findings = typeof row.findings_json === 'string' ? JSON.parse(row.findings_json) : row.findings_json;
  return {
    id: String(row.id), leadId: String(row.lead_id), clientName: String(row.client_name), phone: String(row.phone), city: String(row.city || ''),
    createdAt: new Date(row.created_at as Date | string).toISOString(), planName: String(row.plan_name), north: String(row.north), entrance: String(row.entrance),
    rooms: rooms as VastuReport['rooms'], roomSizes: roomSizes as VastuReport['roomSizes'], consultation:roomsJson?.consultation, lockedDesign: roomsJson?.lockedDesign, interiorDesign: interiorDesign as VastuReport['interiorDesign'], score: row.score === null ? null : Number(row.score), scoreBasis: String(row.score_basis),
    findings: findings as VastuReport['findings'], status: String(row.status) as VastuReport['status'],
    architectNotes: row.architect_notes ? String(row.architect_notes) : undefined,
    aiInterpretation: row.ai_text ? { text: String(row.ai_text), createdAt: new Date(row.ai_created_at as Date | string).toISOString() } : undefined,
    aiInterpretationError: row.ai_error ? String(row.ai_error) : undefined,
  };
}
