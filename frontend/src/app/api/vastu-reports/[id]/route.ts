import { readAppointment } from '@/lib/consultationDetails';
import { withReports, localReportsEnabled, reviewLocalReport } from '@/lib/localVastuReports';
import { NextRequest, NextResponse } from 'next/server';
import { ensureVastuSchema, getVastuPool, rowToVastuReport } from '@/lib/vastuDb';
import type { PoolConnection } from 'mysql2/promise';

export const runtime = 'nodejs';

function authorized(request: NextRequest) {
  const key = process.env.STUDIO_VASTU_REVIEW_KEY;
  return !!key && request.cookies.get('lhasa_vastu_review')?.value === key;
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  if (!authorized(request))
    return NextResponse.json({ error: 'Studio review access is required.' }, { status: 401 });
  let connection: PoolConnection | undefined;
  try {
    const body = await request.json();
    if ('appointment' in body) {
      const a = readAppointment(body.appointment);
      if (!a)
        return NextResponse.json(
          { error: 'Check status, expert and appointment. Scheduling requires a future time.' },
          { status: 400 },
        );
      const value = JSON.stringify(a);
      if (localReportsEnabled()) {
        const row = withReports((db) =>
          db
            .prepare(
              "UPDATE reports SET data=json_set(data,'$.consultation.appointment',json(?)) WHERE id=? AND json_extract(data,'$.consultation.paymentId') IS NOT NULL RETURNING data",
            )
            .get(value, params.id),
        );
        return row
          ? NextResponse.json({ report: JSON.parse(row.data) })
          : NextResponse.json({ error: 'Paid booking not found.' }, { status: 404 });
      }
      await ensureVastuSchema();
      connection = await getVastuPool().getConnection();
      await connection.execute(
        "UPDATE lhasa_vastu_reports SET rooms_json=JSON_SET(rooms_json,'$.consultation.appointment',JSON_EXTRACT(?,'$')) WHERE id=? AND JSON_EXTRACT(rooms_json,'$.consultation.paymentId') IS NOT NULL",
        [value, params.id],
      );
      const [rows] = await connection.execute(
        "SELECT * FROM lhasa_vastu_reports WHERE id=? AND JSON_EXTRACT(rooms_json,'$.consultation.paymentId') IS NOT NULL",
        [params.id],
      );
      const row = (rows as Record<string, unknown>[])[0];
      return row
        ? NextResponse.json({ report: rowToVastuReport(row) })
        : NextResponse.json({ error: 'Paid booking not found.' }, { status: 404 });
    }
    const notes = String(body.notes || '')
      .trim()
      .slice(0, 3000);
    if (notes.length < 10)
      return NextResponse.json({ error: 'Add architect review notes before saving.' }, { status: 400 });
    if (localReportsEnabled()) {
      const report = reviewLocalReport(params.id, notes);
      return report
        ? NextResponse.json({ report })
        : NextResponse.json({ error: 'Report not found.' }, { status: 404 });
    }
    await ensureVastuSchema();
    connection = await getVastuPool().getConnection();
    await connection.execute(
      "UPDATE lhasa_vastu_reports SET status='Reviewed by architect', architect_notes=? WHERE id=?",
      [notes, params.id],
    );
    const [rows] = await connection.execute('SELECT * FROM lhasa_vastu_reports WHERE id=? LIMIT 1', [
      params.id,
    ]);
    const row = (rows as Record<string, unknown>[])[0];
    if (!row) return NextResponse.json({ error: 'Report not found.' }, { status: 404 });
    return NextResponse.json({ report: rowToVastuReport(row) });
  } catch {
    return NextResponse.json({ error: 'Could not save the review.' }, { status: 503 });
  } finally {
    connection?.release();
  }
}
