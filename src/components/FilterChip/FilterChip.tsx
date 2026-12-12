import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { cx } from '../../cx';
import type { Dataset } from '../../dataset';
import { focusBeside, isRemoveKey } from '../../behaviour/filter';
import { renderGlyph, type GlyphSlot } from '../../glyph-slot';
import { Icon } from '../Icon';
import { Menu } from '../Menu';
import s from './FilterChip.module.css';

type SegmentProps = Omit<ComponentProps<'button'>, 'children' | 'onClick'> & Dataset;

export type FilterChipProps = Omit<ComponentProps<'span'>, 'children' | 'onKeyDown'> & {
  /** The property the filter tests, such as Status. */
  property: string;
  /** A glyph before the property name, by package name or as a node. */
  glyph?: GlyphSlot;
  /** How the property is compared with the value, such as "is" or "is not". Leave it out for a chip with no operator. */
  operator?: string;
  /** What the property is compared with, such as Failed. Leave it out for a chip with no value. */
  value?: string;
  /** Shows the remove segment and is called when it is pressed, or when Backspace or Delete is pressed on the chip. */
  onRemove?: () => void;
  /** MenuItem elements the property segment opens. Without them the segment is a plain button. */
  propertyMenu?: ReactNode;
  /** MenuItem elements the operator segment opens. */
  operatorMenu?: ReactNode;
  /** MenuItem elements the value segment opens. */
  valueMenu?: ReactNode;
  /** Props for the property button, such as an onClick or a data attribute. */
  propertyProps?: SegmentProps & Pick<ComponentProps<'button'>, 'onClick'>;
  /** Props for the operator button. */
  operatorProps?: SegmentProps & Pick<ComponentProps<'button'>, 'onClick'>;
  /** Props for the value button. */
  valueProps?: SegmentProps & Pick<ComponentProps<'button'>, 'onClick'>;
  /** Props for the remove button. Its name defaults to "Remove filter" and the property. */
  removeProps?: SegmentProps;
  /** Stops every segment from taking focus or presses. */
  disabled?: boolean;
};

/** Wraps a segment in a Menu when the caller supplied one, so the segment opens it. */
function withMenu(button: ReactElement, menu: ReactNode) {
  return menu ? <Menu trigger={button}>{menu}</Menu> : button;
}

/**
 * One filter as a single object of up to four segments: the property, the operator, the value and a
 * remove button. Each segment is a button and a tab stop, and may open a menu. Backspace or Delete on
 * the chip removes it.
 */
export function FilterChip({
  property,
  glyph,
  operator,
  value,
  onRemove,
  propertyMenu,
  operatorMenu,
  valueMenu,
  propertyProps,
  operatorProps,
  valueProps,
  removeProps,
  disabled = false,
  className,
  ...rest
}: FilterChipProps) {
  const label = ['Filter:', property, operator, value].filter(Boolean).join(' ');
  const remove = (chip: Element) => {
    focusBeside(chip);
    onRemove?.();
  };
  return (
    <span
      aria-label={label}
      {...rest}
      role="group"
      className={cx(s.root, className)}
      data-disabled={disabled ? '' : undefined}
      onKeyDown={(event) => {
        const chip = event.currentTarget;
        if (!onRemove || disabled || !isRemoveKey(event.nativeEvent)) return;
        if (!(event.target instanceof Node) || !chip.contains(event.target)) return;
        event.preventDefault();
        remove(chip);
      }}
    >
      {withMenu(
        <button
          type="button"
          {...propertyProps}
          className={cx(s.property, propertyProps?.className)}
          disabled={disabled}
        >
          {glyph !== undefined && renderGlyph(glyph)}
          <span>{property}</span>
        </button>,
        propertyMenu,
      )}
      {operator !== undefined &&
        withMenu(
          <button
            type="button"
            {...operatorProps}
            className={cx(s.operator, operatorProps?.className)}
            disabled={disabled}
          >
            {operator}
          </button>,
          operatorMenu,
        )}
      {value !== undefined &&
        withMenu(
          <button
            type="button"
            {...valueProps}
            className={cx(s.value, valueProps?.className)}
            disabled={disabled}
          >
            {value}
          </button>,
          valueMenu,
        )}
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove filter ${property}`}
          {...removeProps}
          className={cx(s.remove, removeProps?.className)}
          disabled={disabled}
          onClick={(event) => {
            const chip = event.currentTarget.parentElement;
            if (chip) remove(chip);
          }}
        >
          <Icon name="close" />
        </button>
      )}
    </span>
  );
}
