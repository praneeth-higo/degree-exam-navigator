import { useState, type ComponentProps } from 'react';
import { Eye, EyeSlash } from '@phosphor-icons/react';
import { Button } from './button';

type PasswordFieldProps = Omit<ComponentProps<'input'>, 'type'> & { label: string };

export function PasswordField({ label, className = '', ...props }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const action = `${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`;
  return <div className="form-field">
    <label htmlFor={props.id}>{label}</label>
    <div className="relative">
      <input {...props} className={`w-full pr-12! ${className}`} type={visible ? 'text' : 'password'} />
      <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 size-8 -translate-y-1/2 text-muted-foreground"
        aria-label={action} title={action} aria-pressed={visible} aria-controls={props.id}
        onClick={() => setVisible(value => !value)}>
        {visible ? <EyeSlash weight="fill" size={18} /> : <Eye weight="fill" size={18} />}
      </Button>
    </div>
  </div>;
}