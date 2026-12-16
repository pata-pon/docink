import type { MouseEvent, ReactNode } from 'react';
import { Box, IconButton, Tooltip } from '@mui/material';
import { tokens } from '../../theme';

interface ToolButtonProps {
  label: string;
  children: ReactNode;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  disabled?: boolean;
  active?: boolean;
  size?: 'small' | 'medium';
  shortcut?: string;
}

/**
 * Square icon control used in every document toolbar.
 * 36x36 (medium) / 30x30 (small); active = brand tint.
 */
export function ToolButton({ label, children, onClick, disabled, active, size = 'medium', shortcut }: ToolButtonProps) {
  const title = shortcut ? `${label}  ·  ${shortcut}` : label;
  return (
    <Tooltip title={title}>
      <span style={{ display: 'flex', flexShrink: 0 }}>
        <IconButton
          aria-label={label}
          aria-pressed={active || undefined}
          size={size}
          onClick={onClick}
          disabled={disabled}
          sx={
            active
              ? {
                  backgroundColor: tokens.color.brand100,
                  color: tokens.color.brand500,
                  '&:hover': { backgroundColor: tokens.color.brand100, color: tokens.color.brand500 },
                }
              : {
                  // Explicit token color so icons stay readable in dark scheme
                  // (MUI's default action color assumes the light palette).
                  color: tokens.color.ink700,
                  '&:hover': { backgroundColor: tokens.color.ink100, color: tokens.color.ink900 },
                }
          }
        >
          {children}
        </IconButton>
      </span>
    </Tooltip>
  );
}

export function ToolbarDivider() {
  return <Box aria-hidden sx={{ width: '1px', height: 20, backgroundColor: tokens.color.divider, mx: 1, flexShrink: 0 }} />;
}

export function ToolbarSpacer() {
  return <Box sx={{ flex: 1 }} />;
}

interface SwatchProps {
  color: string;
  selected?: boolean;
  label: string;
  onClick: () => void;
}

export function Swatch({ color, selected, label, onClick }: SwatchProps) {
  return (
    <Tooltip title={label}>
      <Box
        component="button"
        type="button"
        aria-label={label}
        aria-pressed={selected}
        onClick={onClick}
        sx={{
          width: 24,
          height: 24,
          flexShrink: 0,
          padding: 0,
          borderRadius: '50%',
          border: '2px solid transparent',
          backgroundColor: color,
          cursor: 'pointer',
          // Selection halo: contrasting ring so the active preset reads at a glance.
          boxShadow: selected
            ? `0 0 0 2px ${tokens.color.paper}, 0 0 0 4px ${tokens.color.brand500}`
            : 'inset 0 0 0 1px rgba(11,15,20,0.12)',
          outlineOffset: 2,
          transition: 'transform 100ms ease',
          '&:hover': { transform: 'scale(1.08)' },
        }}
      />
    </Tooltip>
  );
}
