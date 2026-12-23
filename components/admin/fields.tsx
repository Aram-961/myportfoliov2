'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, ImagePlus, Italic, Loader2, X } from 'lucide-react';

import { valueIconMap } from '@/components/icons';
import { uploadImage } from '@/lib/admin-api';
import { getIn, type ContentPath } from '@/lib/content/path';
import { valueIcons, type ValueIcon } from '@/lib/content/schema';
import { prepareImage } from '@/lib/image';
import { cn } from '@/lib/utils';
import { useEditor } from './editor';

export const inputStyle =
  'w-full rounded-lg border border-white/[0.12] bg-white/[0.035] px-3 py-2.5 text-base leading-snug text-bone transition placeholder:text-bone-dim hover:border-white/20 focus:border-accent/70 focus:outline-none focus:ring-2 focus:ring-accent/25 focus:ring-offset-0 aria-[invalid=true]:border-danger/70 sm:text-[15px]';

const buttonStyle =
  'inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition disabled:pointer-events-none disabled:opacity-50';
export const quietButton = `${buttonStyle} border border-white/[0.12] text-bone hover:border-white/25 hover:bg-white/[0.05]`;
export const plainButton = `${buttonStyle} text-bone-muted hover:bg-white/[0.06] hover:text-bone`;

type FieldProps = {
  path: ContentPath;
  label: string;
  hint?: ReactNode;
  className?: string;
};

/** Label, hint and message around an input. Everything is tied together for screen readers. */
export function Field({
  path,
  label,
  hint,
  className,
  corner,
  children,
}: FieldProps & {
  corner?: ReactNode;
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined }) => ReactNode;
}) {
  const { errorAt } = useEditor();
  const error = errorAt(path);
  const described = [hint && `${path}-hint`, error && `${path}-error`].filter(Boolean).join(' ');

  return (
    <div className={className}>
      <div className='mb-1.5 flex min-h-6 items-center justify-between gap-3'>
        <label htmlFor={path} className='text-sm font-medium text-bone'>
          {label}
        </label>
        {corner}
      </div>
      {children({ id: path, 'aria-invalid': Boolean(error), 'aria-describedby': described || undefined })}
      {error && (
        <p id={`${path}-error`} className='mt-1.5 text-sm text-danger'>
          {error}
        </p>
      )}
      {hint && (
        <p id={`${path}-hint`} className='mt-1.5 text-[13px] leading-snug text-bone-muted'>
          {hint}
        </p>
      )}
    </div>
  );
}

export function TextField({
  type = 'text',
  placeholder,
  icon,
  ...field
}: FieldProps & { type?: 'text' | 'email' | 'url'; placeholder?: string; icon?: ReactNode }) {
  const { draft, set, touch } = useEditor();
  return (
    <Field {...field}>
      {(props) => (
        <div className='relative'>
          {icon && (
            <span className='pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-bone-muted'>
              {icon}
            </span>
          )}
          <input
            {...props}
            type={type}
            placeholder={placeholder}
            value={String(getIn(draft, field.path) ?? '')}
            onChange={(event) => set(field.path, event.target.value)}
            onBlur={() => touch(field.path)}
            className={cn(inputStyle, Boolean(icon) && 'pl-9')}
          />
        </div>
      )}
    </Field>
  );
}

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** A text area that is always as tall as its text. */
function GrowingText({
  value,
  rows,
  inputRef,
  ...props
}: React.ComponentProps<'textarea'> & { inputRef?: React.RefObject<HTMLTextAreaElement | null> }) {
  const own = useRef<HTMLTextAreaElement>(null);
  const ref = inputRef ?? own;
  useBrowserLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const fit = () => {
      element.style.height = 'auto';
      element.style.height = `${element.scrollHeight + 2}px`;
    };
    fit();
    // Narrower means more lines
    let width = element.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (element.offsetWidth === width) return;
      width = element.offsetWidth;
      fit();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [value, ref]);
  return <textarea ref={ref} rows={rows} value={value} className={cn(inputStyle, 'resize-none')} {...props} />;
}

export function TextArea({ rows = 3, placeholder, ...field }: FieldProps & { rows?: number; placeholder?: string }) {
  const { draft, set, touch } = useEditor();
  return (
    <Field {...field}>
      {(props) => (
        <GrowingText
          {...props}
          rows={rows}
          placeholder={placeholder}
          value={String(getIn(draft, field.path) ?? '')}
          onChange={(event) => set(field.path, event.target.value)}
          onBlur={() => touch(field.path)}
        />
      )}
    </Field>
  );
}

/** A heading. Selected words can be switched to the italic serif, which is stored as *asterisks*. */
export function HeadingField({ hint, ...field }: FieldProps) {
  const { draft, set, touch } = useEditor();
  const input = useRef<HTMLTextAreaElement>(null);
  const value = String(getIn(draft, field.path) ?? '');

  const toggleItalic = () => {
    const element = input.current;
    if (!element) return;
    let { selectionStart: start, selectionEnd: end } = element;
    if (start === end) {
      // Nothing selected: take the word the cursor is in
      while (start > 0 && !/\s/.test(value[start - 1])) start--;
      while (end < value.length && !/\s/.test(value[end])) end++;
    }
    while (start < end && /\s/.test(value[start])) start++;
    while (end > start && /\s/.test(value[end - 1])) end--;
    if (start === end) return;

    const chosen = value.slice(start, end);
    const wrapped = value[start - 1] === '*' && value[end] === '*';
    let next: string;
    if (wrapped) next = value.slice(0, start - 1) + chosen + value.slice(end + 1);
    else if (chosen.includes('*')) next = value.slice(0, start) + chosen.replaceAll('*', '') + value.slice(end);
    else next = `${value.slice(0, start)}*${chosen}*${value.slice(end)}`;
    set(field.path, next);

    const shift = wrapped ? -1 : chosen.includes('*') ? 0 : 1;
    const length = chosen.replaceAll('*', '').length;
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(start + shift, start + shift + length);
    });
  };

  return (
    <Field
      {...field}
      hint={hint}
      corner={
        <button
          type='button'
          // Keeps the text selected while clicking
          onMouseDown={(event) => event.preventDefault()}
          onClick={toggleItalic}
          title='Select words, then make them italic'
          className='-my-1 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] text-bone-muted transition hover:bg-white/[0.06] hover:text-bone'
        >
          <Italic size={14} aria-hidden /> Italic
        </button>
      }
    >
      {(props) => (
        <GrowingText
          {...props}
          inputRef={input}
          rows={1}
          value={value}
          onChange={(event) => set(field.path, event.target.value.replace(/\n/g, ' '))}
          onBlur={() => touch(field.path)}
        />
      )}
    </Field>
  );
}

export function NumberField(field: FieldProps & { step?: string }) {
  const { draft, set, touch } = useEditor();
  const value = getIn(draft, field.path) as number | null;
  const [text, setText] = useState(String(value ?? ''));
  // Follows changes made elsewhere, like on the map, without disturbing "33." while typing
  const shown = text !== '' && Number(text) === value ? text : value === null ? text : String(value);

  return (
    <Field {...field}>
      {(props) => (
        <input
          {...props}
          inputMode='decimal'
          value={shown}
          onChange={(event) => {
            const typed = event.target.value.replace(',', '.');
            const number = typed.trim() === '' ? NaN : Number(typed);
            setText(typed);
            set(field.path, Number.isFinite(number) ? number : null);
          }}
          onBlur={() => touch(field.path)}
          className={cn(inputStyle, 'tabular-nums')}
        />
      )}
    </Field>
  );
}

export function SelectField({ options, ...field }: FieldProps & { options: { value: string; label: string }[] }) {
  const { draft, set, touch } = useEditor();
  return (
    <Field {...field}>
      {(props) => (
        <div className='relative'>
          <select
            {...props}
            value={String(getIn(draft, field.path) ?? '')}
            onChange={(event) => set(field.path, event.target.value)}
            onBlur={() => touch(field.path)}
            className={cn(inputStyle, 'appearance-none truncate bg-ink-800 pr-9')}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={15}
            aria-hidden
            className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-bone-muted'
          />
        </div>
      )}
    </Field>
  );
}

export function SwitchField({ path, label, hint }: FieldProps) {
  const { draft, set } = useEditor();
  const on = Boolean(getIn(draft, path));
  return (
    <div className='flex items-start justify-between gap-6'>
      <div>
        <label id={`${path}-label`} htmlFor={path} className='text-sm font-medium text-bone'>
          {label}
        </label>
        {hint && (
          <p id={`${path}-hint`} className='mt-0.5 text-[13px] leading-snug text-bone-muted'>
            {hint}
          </p>
        )}
      </div>
      <button
        id={path}
        type='button'
        role='switch'
        aria-checked={on}
        aria-labelledby={`${path}-label`}
        aria-describedby={hint ? `${path}-hint` : undefined}
        onClick={() => set(path, !on)}
        className={cn(
          'relative mt-0.5 h-6 w-10 shrink-0 rounded-full border transition',
          on ? 'border-accent bg-accent' : 'border-white/20 bg-white/[0.06] hover:border-white/35'
        )}
      >
        <span
          className={cn(
            'absolute left-[3px] top-[3px] h-4 w-4 rounded-full transition-transform duration-200',
            on ? 'translate-x-4 bg-ink' : 'bg-bone-muted'
          )}
        />
      </button>
    </div>
  );
}

/** Short words as chips. Enter or a comma adds one, Backspace in the empty field takes the last one back. */
export function TagsField({ noun, ...field }: FieldProps & { noun: string }) {
  const { draft, set, touch, errorAt } = useEditor();
  const tags = (getIn(draft, field.path) as string[]) ?? [];
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const add = (raw: string) => {
    const known = new Set(tags.map((tag) => tag.toLowerCase()));
    const fresh = raw
      .split(/[,\n]/)
      .map((tag) => tag.trim())
      .filter((tag) => tag && !known.has(tag.toLowerCase()) && known.add(tag.toLowerCase()));
    if (fresh.length) set(field.path, [...tags, ...fresh]);
    setText('');
  };
  const remove = (index: number) => {
    set(field.path, tags.filter((_, i) => i !== index));
    input.current?.focus();
  };
  const firstTagError = tags.map((_, i) => errorAt(`${field.path}.${i}` as ContentPath)).find(Boolean);

  return (
    <Field {...field}>
      {(props) => (
        <>
          <div
            onClick={(event) => event.target === event.currentTarget && input.current?.focus()}
            className='flex flex-wrap gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.035] p-2 transition focus-within:border-accent/70 focus-within:ring-2 focus-within:ring-accent/25 hover:border-white/20'
          >
            {tags.map((tag, i) => (
              <span
                key={`${tag}-${i}`}
                className={cn(
                  'inline-flex max-w-full items-center gap-0.5 rounded-md bg-white/[0.08] py-1 pl-2.5 pr-1 text-sm',
                  errorAt(`${field.path}.${i}` as ContentPath) && 'ring-1 ring-danger/70'
                )}
              >
                <span className='truncate'>{tag}</span>
                <button
                  type='button'
                  onClick={() => remove(i)}
                  aria-label={`Remove ${tag}`}
                  className='grid h-6 w-6 shrink-0 place-items-center rounded text-bone-muted transition hover:bg-white/10 hover:text-bone'
                >
                  <X size={13} aria-hidden />
                </button>
              </span>
            ))}
            <input
              {...props}
              ref={input}
              value={text}
              placeholder={`Add ${noun}`}
              onChange={(event) => (event.target.value.includes(',') ? add(event.target.value) : setText(event.target.value))}
              onPaste={(event) => {
                const pasted = event.clipboardData.getData('text');
                if (!/[,\n]/.test(pasted)) return;
                event.preventDefault();
                add(text + pasted);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  add(text);
                } else if (event.key === 'Backspace' && !text && tags.length) {
                  remove(tags.length - 1);
                }
              }}
              onBlur={() => {
                add(text);
                touch(field.path);
              }}
              className='min-w-[7rem] flex-1 bg-transparent px-1.5 py-1 text-base placeholder:text-bone-dim focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 sm:text-sm'
            />
          </div>
          {firstTagError && <p className='mt-1.5 text-sm text-danger'>{firstTagError}</p>}
        </>
      )}
    </Field>
  );
}

const iconNames: Record<ValueIcon, string> = {
  sparkles: 'Sparkles',
  code: 'Code',
  globe: 'Globe',
  layers: 'Layers',
  zap: 'Lightning',
  heart: 'Heart',
  shield: 'Shield',
  rocket: 'Rocket',
  palette: 'Palette',
  users: 'People',
};

export function IconField({ path }: { path: ContentPath }) {
  const { draft, set } = useEditor();
  const chosen = getIn(draft, path);
  const group = useId();
  return (
    <fieldset>
      <legend className='mb-1.5 text-sm font-medium'>Icon</legend>
      <div className='flex flex-wrap gap-1.5'>
        {valueIcons.map((name) => {
          const Icon = valueIconMap[name];
          return (
            <label
              key={name}
              title={iconNames[name]}
              className='grid h-10 w-10 cursor-pointer place-items-center rounded-lg border border-white/[0.12] text-bone-muted transition hover:border-white/25 hover:text-bone has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:text-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent'
            >
              <input
                type='radio'
                name={group}
                checked={chosen === name}
                onChange={() => set(path, name)}
                aria-label={iconNames[name]}
                className='sr-only'
              />
              <Icon size={18} aria-hidden />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** `waiting` says what is on its way while a picture comes from somewhere else. */
export function ImageField({ path, label, hint, waiting }: FieldProps & { waiting?: string }) {
  const { draft, set, errorAt } = useEditor();
  const [state, setState] = useState<'idle' | 'busy'>('idle');
  const [problem, setProblem] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const image = String(getIn(draft, path) ?? '');
  const error = problem ?? errorAt(path);
  const busy = state === 'busy' ? 'Uploading' : waiting;

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setProblem(null);
    if (!/^image\/(png|jpeg|webp|avif|gif)$/.test(file.type)) {
      setProblem('Use a PNG, JPG, WebP, AVIF or GIF image.');
      return;
    }
    setState('busy');
    const ready = await prepareImage(file).catch(() => null);
    if (ready) {
      const answer = await uploadImage(ready);
      if (answer.ok) set(path, answer.path);
      else setProblem(answer.error);
    } else {
      setProblem('This file can’t be opened as an image. Try another one.');
    }
    setState('idle');
  };

  return (
    <div>
      <p id={`${path}-label`} className='mb-1.5 text-sm font-medium'>
        {label}
      </p>
      <div
        id={path}
        tabIndex={-1}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          if (!busy) void upload(event.dataTransfer.files[0]);
        }}
        className={cn(
          'relative grid aspect-[16/9] place-items-center overflow-hidden rounded-lg border bg-white/[0.035] transition',
          image ? 'border-white/[0.12]' : 'border-dashed border-white/20',
          over && 'border-accent bg-accent-soft'
        )}
      >
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- drafts change too often for the optimizer
          <img src={image} alt='' className='absolute inset-0 h-full w-full object-cover object-left-top' />
        ) : (
          !busy && (
            <button
              type='button'
              onClick={() => input.current?.click()}
              aria-describedby={`${path}-label`}
              className='flex h-full w-full flex-col items-center justify-center gap-2 text-sm text-bone-muted transition hover:text-bone'
            >
              <ImagePlus size={22} aria-hidden />
              Choose an image, or drop one here
            </button>
          )
        )}
        {busy && (
          <div role='status' className='absolute inset-0 grid place-items-center bg-ink/70 text-sm'>
            <span className='flex items-center gap-2'>
              <Loader2 size={16} className='animate-spin' aria-hidden /> {busy}
            </span>
          </div>
        )}
      </div>
      <input
        ref={input}
        type='file'
        accept='image/png,image/jpeg,image/webp,image/avif,image/gif'
        tabIndex={-1}
        aria-hidden
        className='hidden'
        onChange={(event) => {
          void upload(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      {image && (
        <div className='mt-2 flex gap-2'>
          <button type='button' disabled={Boolean(busy)} onClick={() => input.current?.click()} className={quietButton}>
            Replace image
          </button>
          <button type='button' disabled={Boolean(busy)} onClick={() => set(path, '')} className={plainButton}>
            Remove
          </button>
        </div>
      )}
      {error && (
        <p role='alert' className='mt-1.5 text-sm text-danger'>
          {error}
        </p>
      )}
      {hint && <p className='mt-1.5 text-[13px] leading-snug text-bone-muted'>{hint}</p>}
    </div>
  );
}
