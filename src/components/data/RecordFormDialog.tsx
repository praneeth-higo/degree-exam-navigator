import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export interface FieldDef {
  name: string; label: string; type?: 'text' | 'number' | 'email' | 'date' | 'time' | 'select';
  options?: readonly { value: string; label: string }[]; placeholder?: string; disabled?: boolean;
}
interface RecordFormDialogProps<T> {
  open: boolean; onOpenChange: (open: boolean) => void;
  title: string; description: string; submitLabel?: string;
  fields: readonly FieldDef[]; schema: z.ZodType<T>; defaults: Record<string, string>;
  onSubmit: (values: T) => Promise<void>;
}
/** Small add/edit form: values are validated with the given schema before `onSubmit` runs. */
export function RecordFormDialog<T>({ open, onOpenChange, title, description, submitLabel = 'Save', fields, schema, defaults, onSubmit }: RecordFormDialogProps<T>) {
  const form = useForm<Record<string, string>>({ defaultValues: defaults });
  const [failure, setFailure] = useState('');
  // Refill the form each time it opens; `defaults` is read at that moment only.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) { form.reset(defaults); setFailure(''); } }, [open]);
  const submit = form.handleSubmit(async values => {
    setFailure('');
    const result = schema.safeParse(values);
    if (!result.success) {
      for (const issue of result.error.issues) form.setError(String(issue.path[0] ?? fields[0]?.name ?? 'root'), { message: issue.message });
      return;
    }
    try { await onSubmit(result.data); onOpenChange(false); }
    catch (error) { setFailure(error instanceof Error ? error.message : 'Could not save. Please try again.'); }
  });
  const errors = form.formState.errors;
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent>
    <DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription>
    <form onSubmit={submit} noValidate>
      {fields.map(field => {
        const id = `record-${field.name}`; const message = errors[field.name]?.message;
        return <div key={field.name}>
          <label className="form-field" htmlFor={id}>{field.label}
            {field.type === 'select'
              ? <select id={id} disabled={field.disabled} aria-invalid={Boolean(message)} {...form.register(field.name)}>
                  <option value="">Choose…</option>
                  {field.options?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              : <input id={id} type={field.type ?? 'text'} placeholder={field.placeholder} disabled={field.disabled} aria-invalid={Boolean(message)} {...form.register(field.name)} />}
          </label>
          {message && <p className="-mt-3 text-xs text-danger">{message}</p>}
        </div>;
      })}
      {failure && <p role="alert" className="my-4 text-sm text-danger">{failure}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? 'Saving…' : submitLabel}</Button>
      </div>
    </form>
  </DialogContent></Dialog>;
}
