import { supabase } from '@/integrations/supabase/client';
import { dbMessage } from './db-errors';
import { deletedFilesSchema, type RecordEntity } from './admin-control-schema';
/** Removes the record atomically with its audit entry, then deletes its now-unlinked private files. */
export async function deleteRecord(entity: RecordEntity, id: string) {
  const { data, error } = await supabase.rpc('admin_delete_record', { _entity: entity, _id: id });
  if (error) throw new Error(error.code === 'P0001' ? error.message : dbMessage(error, 'Could not delete the record. Please try again.'));
  const result = deletedFilesSchema.parse(data);
  for (const file of result.files) {
    const removed = await supabase.storage.from(file.bucket).remove([file.path]);
    if (removed.error) return 'Record deleted, but its private PDF could not be removed from storage. Retry the file cleanup in Cloud storage.';
  }
  return '';
}
export async function removeSchedulePdf(id: string) {
  const { data, error } = await supabase.rpc('admin_remove_schedule_pdf', { _assessment_id: id });
  if (error) throw new Error(error.code === 'P0001' ? error.message : 'Could not remove the official PDF.');
  const removed = await supabase.storage.from('schedule-pdfs').remove([data]);
  return removed.error ? 'PDF detached, but the private file could not be removed from storage.' : '';
}
