import { ThemeProvider, CssBaseline } from '@mui/material';
import {
  AppBar,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  CloseRounded,
  DarkModeRounded,
  DescriptionRounded,
  FolderOpenRounded,
  HistoryRounded,
  LightModeRounded,
  PictureAsPdfRounded,
  UploadFileRounded,
} from '@mui/icons-material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, useEffect, useCallback, useRef, type DragEvent } from 'react';
import { pickDocument, readDocument, base64ToBlob, type DocumentPayload } from './lib/tauriCommands';
import { PdfViewer } from './features/document/PdfViewer';
import { DocxViewer } from './features/document/DocxViewer';
import { useDocumentStore } from './store/documentStore';
import { theme, tokens } from './theme';

const queryClient = new QueryClient();
const RECENT_KEY = 'docink.recent';

function loadRecent(): string[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return []; }
}
function saveRecent(paths: string[]) {
  localStorage.setItem(RECENT_KEY, JSON.stringify(paths.slice(0, 8)));
}
function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function fileToPayload(file: File): Promise<DocumentPayload> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve({
        name: file.name,
        path: file.name,
        extension: file.name.split('.').pop()?.toLowerCase() || '',
        size: file.size,
        data_base64: result.split(',')[1] || '',
      });
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function Brand() {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', flexShrink: 0 }}>
      <Box
        sx={{
          width: 30,
          height: 30,
          borderRadius: '9px',
          background: `linear-gradient(135deg, ${tokens.color.brand400} 0%, ${tokens.color.brand500} 55%, ${tokens.color.brandDark} 100%)`,
          display: 'grid',
          placeItems: 'center',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35), 0 1px 2px rgba(11,15,20,0.18)',
        }}
      >
        <svg width="17" height="17" viewBox="0 0 17 17" aria-hidden="true">
          <path
            d="M3 12.4c2.7-.2 3.4-6.6 6.1-6.6 2.4 0 2.4 5.4 4.9 4.5"
            fill="none"
            stroke="#fff"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </Box>
      <Typography sx={{ fontSize: 15, fontWeight: 700, letterSpacing: '-0.02em', color: tokens.color.ink900 }}>
        DocInk
      </Typography>
    </Stack>
  );
}

function EmptyState({ onOpen, onRecent, dragging, error }: { onOpen: () => void; onRecent: (el: HTMLElement) => void; dragging: boolean; error?: string | null }) {
  return (
    <Box
      sx={{
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        p: 3,
        overflow: 'auto',
        backgroundImage: `radial-gradient(${tokens.color.ink300} 1px, transparent 1px)`,
        backgroundSize: '22px 22px',
      }}
    >
      <Box sx={{ width: '100%', maxWidth: 540, textAlign: 'center', py: 4 }}>
        <Box
          sx={{
            width: 64,
            height: 64,
            mx: 'auto',
            borderRadius: '20px',
            backgroundColor: tokens.color.paper,
            border: `1px solid ${tokens.color.divider}`,
            boxShadow: tokens.shadow.raised,
            display: 'grid',
            placeItems: 'center',
            color: tokens.color.brand500,
          }}
        >
          <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
            <path d="M6 22c4.5-.4 5.5-11 10-11 4 0 4 9 8 7.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </Box>

        <Typography variant="h2" sx={{ mt: 2.5 }}>
          Your documents, inked.
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 1, mb: 3, mx: 'auto', maxWidth: 420 }}>
          Open a PDF or DOCX to read, annotate with a pen, and export — entirely on this device.
        </Typography>

        <Box
          sx={{
            border: `1.5px dashed ${dragging ? tokens.color.brand500 : tokens.color.ink300}`,
            borderStyle: dragging ? 'solid' : 'dashed',
            backgroundColor: dragging ? tokens.color.brand50 : tokens.color.paper,
            borderRadius: tokens.radius.xl,
            p: 3,
            transition: 'background-color 140ms ease, border-color 140ms ease',
          }}
        >
          <UploadFileRounded sx={{ fontSize: 26, color: dragging ? 'primary.main' : 'text.disabled' }} />
          <Typography variant="subtitle1" sx={{ mt: 1 }}>
            {dragging ? 'Drop to open' : 'Drop a document here'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            PDF, DOCX — up to 100 MB
          </Typography>
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'center' }}>
            <Button variant="contained" startIcon={<FolderOpenRounded />} onClick={onOpen}>
              Open document
            </Button>
            <Button
              variant="text"
              color="inherit"
              startIcon={<HistoryRounded />}
              onClick={(e) => onRecent(e.currentTarget)}
              sx={{ color: 'text.secondary' }}
            >
              Recent
            </Button>
          </Stack>
        </Box>

        <Stack direction="row" spacing={0.75} sx={{ justifyContent: 'center', mt: 2.5 }}>
          <Chip label="PDF" size="small" />
          <Chip label="DOCX · reflow" size="small" />
          <Chip label="DOCX · fixed layout" size="small" />
        </Stack>
        {error && (
          <Box sx={{ maxWidth: 420, mx: "auto", mt: 2, px: 1.5, py: 1.25, border: `1px solid ${tokens.color.red100}`, backgroundColor: tokens.color.red100, borderRadius: tokens.radius.md, textAlign: "left" }}>
            <Typography variant="body2" color="error">{error}</Typography>
          </Box>
        )}

        <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 2 }}>
          Local-first · Nothing is uploaded · Autosave on
        </Typography>
      </Box>
    </Box>
  );
}

export default function App() {
  const [payload, setPayload] = useState<DocumentPayload | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [colorMode, setColorMode] = useState<'light' | 'dark'>(() => {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('docink.colorMode') : null;
    if (stored === 'light' || stored === 'dark') return stored;
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  const [recentAnchor, setRecentAnchor] = useState<null | HTMLElement>(null);
  const [recent, setRecent] = useState<string[]>(loadRecent());
  const [dragging, setDragging] = useState(false);
  const [openError, setOpenError] = useState<string | null>(null);
  const dragDepth = useRef(0);
  const setCurrent = useDocumentStore((s) => s.setCurrent);
  useEffect(() => {
    document.documentElement.setAttribute('data-color-scheme', colorMode);
    if (typeof localStorage !== 'undefined') localStorage.setItem('docink.colorMode', colorMode);
  }, [colorMode]);

  const openPayload = useCallback((p: DocumentPayload) => {
    const mime = p.extension === 'pdf'
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const blob = base64ToBlob(p.data_base64, mime);
    const url = URL.createObjectURL(blob);
    setPayload((prev) => {
      if (prev?.path === p.path) return prev;
      return p;
    });
    setFileUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    setCurrent({
      id: p.path,
      name: p.name,
      path: p.path,
      type: p.extension === 'pdf' ? 'pdf' : 'docx',
      pageCount: 0,
      pageSizes: [],
      createdAt: new Date().toISOString(),
      modifiedAt: new Date().toISOString(),
    });
    const next = [p.path, ...recent.filter((r) => r !== p.path)];
    setRecent(next);
    saveRecent(next);
  }, [recent, setCurrent]);

  const handleOpen = useCallback(async () => {
    try {
      const p = await pickDocument();
      if (p) openPayload(p);
    } catch (e) {
      console.error(e);
      setOpenError(String(e));
    }
  }, [openPayload]);

  const handleOpenPath = useCallback(async (path: string) => {
    try {
      const p = await readDocument(path);
      openPayload(p);
    } catch (e) {
      console.error(e);
      setOpenError(String(e));
    }
  }, [openPayload]);

  // Tauri drag-and-drop
  useEffect(() => {
    const hasTauri = typeof window !== 'undefined' && Boolean((window as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__);
    if (!hasTauri) return;
    let unlisten: (() => void) | undefined;
    (async () => {
      try {
        const { getCurrentWindow } = await import('@tauri-apps/api/window');
        const promise = getCurrentWindow().onDragDropEvent((event: { payload?: { type?: string; paths?: string[] } }) => {
          if (event.payload?.type === 'drop' && Array.isArray(event.payload.paths) && event.payload.paths.length) {
            handleOpenPath(event.payload.paths[0]);
          }
        });
        unlisten = await promise;
      } catch (e) {
        console.warn('drag-drop init failed', e);
      }
    })();
    return () => { if (unlisten) unlisten(); };
  }, [handleOpenPath]);

  // Browser drag-and-drop (web build)
  const handleDragEnter = (e: DragEvent) => {
    e.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  };
  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  };
  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };
  const handleDrop = async (e: DragEvent) => {
    e.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'pdf' && ext !== 'docx') {
      alert('DocInk opens PDF and DOCX files.');
      return;
    }
    try {
      openPayload(await fileToPayload(file));
    } catch (err) {
      console.error(err);
      setOpenError(String(err));
    }
  };

  const closeDocument = () => {
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setPayload(null);
    setFileUrl(null);
    setCurrent(null);
  };

  const isDocx = payload?.extension === 'docx';

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>
        <Box
          sx={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <AppBar position="static" sx={{ flexShrink: 0 }}>
            <Toolbar sx={{ gap: 1.5 }}>
              <Brand />
              <Divider orientation="vertical" flexItem sx={{ my: 1.75 }} />
              {payload ? (
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{
                    alignItems: 'center',
                    minWidth: 0,
                    border: `1px solid ${tokens.color.divider}`,
                    borderRadius: tokens.radius.pill,
                    pl: 0.5,
                    pr: 0.75,
                    py: 0.25,
                    backgroundColor: tokens.color.paper,
                  }}
                >
                  <Box
                    sx={{
                      width: 24,
                      height: 24,
                      borderRadius: '7px',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                      backgroundColor: isDocx ? tokens.color.brand100 : tokens.color.red100,
                      color: isDocx ? tokens.color.brand500 : tokens.color.red500,
                    }}
                  >
                    {isDocx ? <DescriptionRounded sx={{ fontSize: 15 }} /> : <PictureAsPdfRounded sx={{ fontSize: 15 }} />}
                  </Box>
                  <Typography variant="body2" sx={{ fontWeight: 600, maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {payload.name}
                  </Typography>
                  <Typography variant="caption" color="text.disabled" sx={{ display: { xs: 'none', md: 'block' }, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {payload.path}
                  </Typography>
                </Stack>
              ) : (
                <Typography variant="body2" color="text.disabled">No document open</Typography>
              )}

              <Box sx={{ flex: 1 }} />

              <Tooltip title="Recent documents">
                <Button color="inherit" startIcon={<HistoryRounded />} onClick={(e) => setRecentAnchor(e.currentTarget)} sx={{ color: 'text.secondary' }}>
                  Recent
                </Button>
              </Tooltip>
              <Button variant="contained" startIcon={<FolderOpenRounded />} onClick={handleOpen}>
                Open
              </Button>
              <Tooltip title={colorMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
                <IconButton aria-label="Toggle color mode" onClick={() => setColorMode((mode) => (mode === 'dark' ? 'light' : 'dark'))}>
                  {colorMode === 'dark' ? <LightModeRounded fontSize="small" /> : <DarkModeRounded fontSize="small" />}
                </IconButton>
              </Tooltip>              {payload && (
                <Tooltip title="Close document">
                  <IconButton aria-label="Close document" onClick={closeDocument}>
                    <CloseRounded fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Toolbar>
          </AppBar>

          <Menu anchorEl={recentAnchor} open={Boolean(recentAnchor)} onClose={() => setRecentAnchor(null)}>
            {recent.length === 0 && <MenuItem disabled>No recent files</MenuItem>}
            {recent.map((r) => (
              <MenuItem key={r} onClick={() => { setRecentAnchor(null); handleOpenPath(r); }} sx={{ maxWidth: 420 }}>
                <ListItemText
                  primary={r.split(/[\\/]/).pop()}
                  secondary={r}
                  primaryTypographyProps={{ variant: 'body2', fontWeight: 600, noWrap: true }}
                  secondaryTypographyProps={{ variant: 'caption', noWrap: true }}
                />
              </MenuItem>
            ))}
          </Menu>

          <Box component="main" sx={{ flexGrow: 1, overflow: 'hidden', position: 'relative', backgroundColor: tokens.color.desk }}>
            {!payload || !fileUrl ? (
              <EmptyState onOpen={handleOpen} onRecent={setRecentAnchor} dragging={dragging} error={openError} />
            ) : payload.extension === 'pdf' ? (
              <PdfViewer key={payload.path} fileUrl={fileUrl} fileName={payload.name} documentPath={payload.path} />
            ) : (
              <DocxViewer payload={payload} />
            )}
          </Box>

          <Box
            component="footer"
            sx={{
              height: tokens.size.statusBar,
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              px: 1.5,
              borderTop: `1px solid ${tokens.color.divider}`,
              backgroundColor: tokens.color.paper,
            }}
          >
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: tokens.color.green500 }} />
              <Typography variant="caption" color="text.secondary">Local-first · nothing leaves this device</Typography>
            </Stack>
            <Typography variant="caption" color="text.disabled">
              {payload ? `${payload.extension.toUpperCase()} · ${formatBytes(payload.size)}` : 'DocInk 0.1.0'}
            </Typography>
          </Box>
        </Box>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
