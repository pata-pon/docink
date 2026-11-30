import { useEffect, useState } from 'react';
import mammoth from 'mammoth';
import DOMPurify from 'dompurify';
import { base64ToBlob, type DocumentPayload } from '../../lib/tauriCommands';
import { hasLibreOffice, convertDocxToPdf } from '../../lib/tauriCommands';
import { Box, CircularProgress, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { tokens } from '../../theme';

type ViewMode = 'reflow' | 'fixed';

interface DocxViewerProps {
  payload: DocumentPayload;
}

export function DocxViewer({ payload }: DocxViewerProps) {
  const [mode, setMode] = useState<ViewMode>('reflow');
  const [html, setHtml] = useState<string>('');
  const [fixedAvailable, setFixedAvailable] = useState(false);
  const [converting, setConverting] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    hasLibreOffice().then(setFixedAvailable).catch(() => setFixedAvailable(false));
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const blob = base64ToBlob(payload.data_base64, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        const arrayBuffer = await blob.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        if (cancelled) return;
        setHtml(DOMPurify.sanitize(result.value));
      } catch (e) {
        if (!cancelled) setError(String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => { cancelled = true; };
  }, [payload]);

  useEffect(() => {
    if (mode !== 'fixed') return;
    if (pdfUrl) return;
    let cancelled = false;
    setConverting(true);
    setError(null);
    const run = async () => {
      try {
        const pdfPayload = await convertDocxToPdf(payload.path);
        if (cancelled) return;
        const blob = base64ToBlob(pdfPayload.data_base64, 'application/pdf');
        setPdfUrl(URL.createObjectURL(blob));
      } catch (e) {
        if (!cancelled) setError(String(e));
      } finally {
        if (!cancelled) setConverting(false);
      }
    };
    run();
    return () => { cancelled = true; };
  }, [mode, payload, pdfUrl]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: tokens.color.desk }}>
      <Box
        sx={{
          px: 1.5,
          py: 1,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          flexWrap: 'wrap',
          borderBottom: `1px solid ${tokens.color.divider}`,
          backgroundColor: tokens.color.paper,
        }}
      >
        <ToggleButtonGroup
          size="small"
          exclusive
          value={mode}
          onChange={(_, value) => {
            if (value) setMode(value);
          }}
        >
          <ToggleButton value="reflow">
            <Typography variant="button">Reflow view</Typography>
          </ToggleButton>
          <ToggleButton value="fixed" disabled={!fixedAvailable}>
            <Typography variant="button">Fixed view</Typography>
          </ToggleButton>
        </ToggleButtonGroup>
        {!fixedAvailable && (
          <Typography variant="caption" color="text.disabled">
            Fixed view requires LibreOffice.
          </Typography>
        )}
      </Box>
      <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
        {mode === 'reflow' && (
          loading ? (
            <Stack alignItems="center" spacing={1.5} sx={{ mt: 8 }}>
              <CircularProgress size={26} thickness={4} />
              <Typography variant="body2" color="text.secondary">Converting DOCX…</Typography>
            </Stack>
          ) : error ? (
            <Box sx={{ maxWidth: 420, mx: 'auto', mt: 8 }}>
              <Typography variant="body2" color="error">{error}</Typography>
            </Box>
          ) : (
            <Box
              sx={{
                mx: 'auto',
                maxWidth: 820,
                backgroundColor: tokens.color.paper,
                borderRadius: tokens.radius.lg,
                boxShadow: tokens.shadow.raised,
                border: `1px solid ${tokens.color.divider}`,
                px: 4,
                py: 5,
                '& h1': { fontSize: 22, fontWeight: 700, mb: 1, color: tokens.color.ink900 },
                '& h2': { fontSize: 17, fontWeight: 650, mb: 0.75, color: tokens.color.ink900 },
                '& p': { fontSize: 14, lineHeight: 1.6, mb: 1, color: tokens.color.ink900 },
                '& a': { color: tokens.color.brand500 },
              }}
              className="docx-content"
              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }}
            />
          )
        )}
        {mode === 'fixed' && (
          converting ? (
            <Stack alignItems="center" spacing={1.5} sx={{ mt: 8 }}>
              <CircularProgress size={26} thickness={4} />
              <Typography variant="body2" color="text.secondary">Converting to PDF…</Typography>
            </Stack>
          ) : error ? (
            <Box sx={{ maxWidth: 420, mx: 'auto', mt: 8 }}>
              <Typography variant="body2" color="error">{error}</Typography>
            </Box>
          ) : pdfUrl ? (
            <Box
              sx={{
                height: '100%',
                borderRadius: tokens.radius.md,
                overflow: 'hidden',
                boxShadow: tokens.shadow.raised,
              }}
            >
              <iframe src={pdfUrl} title="Fixed view" style={{ width: '100%', height: '100%', border: 'none', display: 'block' }} />
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary">No fixed view yet.</Typography>
          )
        )}
      </Box>
    </Box>
  );
}
