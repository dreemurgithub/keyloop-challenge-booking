import { FormEvent, ReactNode } from 'react';
import { CREATE_DISABLED, CREATE_DISABLED_TITLE } from '../demo';
import { Alert } from './Alert';

interface Props {
  title: string;
  list: ReactNode;
  form: ReactNode;
  onSubmit: () => void;
  pending: boolean;
  error?: string;
  submitLabel?: string;
}

/** A card with a list of existing records and a small create form. */
export function Section({ title, list, form, onSubmit, pending, error, submitLabel = 'Add' }: Props) {
  function handle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSubmit();
  }
  return (
    <section className="card">
      <h2>{title}</h2>
      {list}
      <form className="form inline-form" onSubmit={handle}>
        {form}
        <button disabled={pending || CREATE_DISABLED} title={CREATE_DISABLED ? CREATE_DISABLED_TITLE : undefined}>
          {submitLabel}
        </button>
      </form>
      <Alert>{error}</Alert>
    </section>
  );
}

export function Rows({ items, empty = 'None yet.' }: { items: ReactNode[]; empty?: string }) {
  if (!items.length) return <p className="muted">{empty}</p>;
  return <ul className="rows">{items}</ul>;
}
