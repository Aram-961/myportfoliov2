'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Reorder, useDragControls } from 'framer-motion';
import { ChevronDown, Eye, EyeOff, GripVertical, Plus, Trash2 } from 'lucide-react';

import { getIn, type ContentPath } from '@/lib/content/path';
import { cn } from '@/lib/utils';
import { newId, useEditor } from './editor';
import { quietButton } from './fields';

type Item = { id: string; visible?: boolean };

type Props<T extends Item> = {
  path: ContentPath;
  /** What one entry is called, like "project" */
  noun: string;
  max: number;
  /** A new, empty entry */
  blank: Omit<T, 'id'>;
  /** Newest entries go first in projects and jobs */
  addTo?: 'start' | 'end';
  nameOf: (item: T) => string;
  detailOf?: (item: T) => string;
  leading?: (item: T) => ReactNode;
  /** Short entries that are always unfolded */
  flat?: boolean;
  empty?: string;
  children: (path: string, item: T) => ReactNode;
};

function Row<T extends Item>({
  item,
  index,
  count,
  props,
  onMove,
  onRemove,
  hasError,
}: {
  item: T;
  index: number;
  count: number;
  props: Props<T>;
  onMove: (to: number) => void;
  onRemove: () => void;
  hasError: boolean;
}) {
  const { set, open, setOpen } = useEditor();
  const controls = useDragControls();
  const path = `${props.path}.${index}`;
  const name = props.nameOf(item) || `New ${props.noun}`;
  const detail = props.detailOf?.(item);
  const unfolded = props.flat || open === item.id;
  const hidden = item.visible === false;

  const handle = (
    <button
      type='button'
      onPointerDown={(event) => controls.start(event)}
      onKeyDown={(event) => {
        const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
        if (!step) return;
        event.preventDefault();
        if (index + step >= 0 && index + step < count) onMove(index + step);
      }}
      aria-label={`Move ${name}. Position ${index + 1} of ${count}. Use the up and down arrow keys.`}
      title='Drag to reorder'
      className='grid h-9 w-7 shrink-0 cursor-grab touch-none place-items-center rounded-md text-bone-dim transition hover:bg-white/[0.06] hover:text-bone active:cursor-grabbing'
    >
      <GripVertical size={16} aria-hidden />
    </button>
  );
  const removeButton = (
    <button
      type='button'
      onClick={onRemove}
      aria-label={`Delete ${name}`}
      title={`Delete this ${props.noun}`}
      className='grid h-9 w-9 shrink-0 place-items-center rounded-md text-bone-dim transition hover:bg-danger/10 hover:text-danger'
    >
      <Trash2 size={15} aria-hidden />
    </button>
  );

  return (
    <Reorder.Item
      as='li'
      value={item.id}
      layout='position'
      dragListener={false}
      dragControls={controls}
      whileDrag={{ zIndex: 1, boxShadow: '0 18px 40px rgba(0,0,0,.55)' }}
      transition={{ duration: 0.2 }}
      id={`item-${item.id}`}
      className={cn(
        'relative rounded-xl border bg-ink-800',
        unfolded && !props.flat ? 'border-white/20' : 'border-white/[0.09]',
        hasError && 'border-danger/50'
      )}
    >
      {props.flat ? (
        <div className='flex items-start gap-1 p-2'>
          {handle}
          <div className='min-w-0 flex-1 py-1'>{props.children(path, item)}</div>
          {removeButton}
        </div>
      ) : (
        <>
          <div className='flex items-center gap-1 p-2'>
            {handle}
            <button
              type='button'
              onClick={() => setOpen(unfolded ? null : item.id)}
              aria-expanded={unfolded}
              className='flex min-w-0 flex-1 items-center gap-3 rounded-md py-1 pl-1 pr-2 text-left'
            >
              {props.leading && <span className={cn('shrink-0 transition', hidden && 'opacity-40')}>{props.leading(item)}</span>}
              <span className='min-w-0 flex-1'>
                <span className={cn('block truncate text-[15px] font-medium', hidden && 'text-bone-muted')}>{name}</span>
                <span className='block truncate text-[13px] text-bone-muted'>
                  {hidden ? 'Hidden from your site' : detail}
                </span>
              </span>
              <ChevronDown
                size={16}
                aria-hidden
                className={cn('shrink-0 text-bone-dim transition-transform duration-200', unfolded && 'rotate-180')}
              />
            </button>
            {item.visible !== undefined && (
              <button
                type='button'
                onClick={() => set(`${path}.visible` as ContentPath, hidden)}
                aria-label={hidden ? `Show ${name} on your site` : `Hide ${name} from your site`}
                title={hidden ? 'Hidden. Click to show it.' : 'Shown. Click to hide it.'}
                className='grid h-9 w-9 shrink-0 place-items-center rounded-md text-bone-muted transition hover:bg-white/[0.06] hover:text-bone'
              >
                {hidden ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
              </button>
            )}
          </div>
          {unfolded && (
            <div className='space-y-5 border-t border-white/[0.08] p-4 sm:p-5'>
              {props.children(path, item)}
              <div className='border-t border-white/[0.08] pt-4'>
                <button
                  type='button'
                  onClick={onRemove}
                  className='inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-danger transition hover:bg-danger/10'
                >
                  <Trash2 size={15} aria-hidden /> Delete this {props.noun}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </Reorder.Item>
  );
}

/** Entries that can be added, reordered (by dragging or with the arrow keys), hidden and deleted. */
export default function SortableList<T extends Item>(props: Props<T>) {
  const { draft, set, setOpen, notify, errorAt, hasErrorIn } = useEditor();
  const items = getIn(draft, props.path) as T[];
  const latest = useRef(items); // for Undo, which runs later
  useEffect(() => {
    latest.current = items;
  }, [items]);
  const [spoken, setSpoken] = useState('');
  const listError = errorAt(props.path);

  const add = () => {
    const item = { ...props.blank, id: newId() } as T;
    set(props.path, props.addTo === 'start' ? [item, ...items] : [...items, item]);
    if (!props.flat) setOpen(item.id);
    // Straight on to typing
    requestAnimationFrame(() => {
      const row = document.getElementById(`item-${item.id}`);
      row?.scrollIntoView({ block: 'nearest' });
      row?.querySelector<HTMLElement>('input:not([type=file]):not([type=radio]), textarea')?.focus();
    });
  };

  const move = (from: number, to: number) => {
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    set(props.path, next);
    setSpoken(`${props.nameOf(items[from]) || props.noun} is now number ${to + 1} of ${items.length}.`);
  };

  const remove = (index: number) => {
    const item = items[index];
    set(props.path, items.filter((_, i) => i !== index));
    notify({
      text: `Deleted ${props.nameOf(item) ? `“${props.nameOf(item)}”` : `the ${props.noun}`}.`,
      action: {
        label: 'Undo',
        run: () => {
          const now = latest.current;
          set(props.path, [...now.slice(0, index), item, ...now.slice(index)]);
        },
      },
    });
  };

  const addButton = (
    <button type='button' onClick={add} disabled={items.length >= props.max} className={quietButton}>
      <Plus size={15} aria-hidden /> Add {/^[aeiou]/.test(props.noun) ? 'an' : 'a'} {props.noun}
    </button>
  );

  return (
    <div id={props.path} tabIndex={-1} className='space-y-3 outline-none'>
      {props.addTo === 'start' && addButton}
      {items.length > 0 ? (
        <Reorder.Group
          as='ol'
          axis='y'
          values={items.map((item) => item.id)}
          onReorder={(ids: string[]) => {
            const byId = new Map(items.map((item) => [item.id, item]));
            set(props.path, ids.map((id) => byId.get(id)));
          }}
          className='space-y-2'
        >
          {items.map((item, i) => (
            <Row<T>
              key={item.id}
              item={item}
              index={i}
              count={items.length}
              props={props}
              onMove={(to) => move(i, to)}
              onRemove={() => remove(i)}
              hasError={hasErrorIn(`${props.path}.${i}` as ContentPath)}
            />
          ))}
        </Reorder.Group>
      ) : (
        <p className='rounded-xl border border-dashed border-white/15 px-4 py-8 text-center text-sm text-bone-muted'>
          {props.empty ?? 'Nothing here yet.'}
        </p>
      )}
      {listError && <p className='text-sm text-danger'>{listError}</p>}
      {props.addTo !== 'start' && addButton}
      <p role='status' className='sr-only'>
        {spoken}
      </p>
    </div>
  );
}
