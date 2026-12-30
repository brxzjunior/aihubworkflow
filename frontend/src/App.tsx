import { useCallback, useEffect, useState } from 'react';
import {
  USE_MOCK,
  approveVideo,
  cancelPublication,
  createPublication,
  getSettings,
  getVideoUrl,
  listPublications,
  listVideos,
  rejectVideo,
  resetMockData,
  updateSettings,
} from './services/api';
import type { Platform, Publication, Settings, Video, VideoStatus } from './types';

type Page = 'Início' | 'Aprovar' | 'Vídeo' | 'Calendário' | 'Ajustes';
type ApTab = 'all' | VideoStatus;

const PAGE_SIZE = 6;
const STATUS_LABEL: Record<VideoStatus, string> = {
  pending: 'Pendente',
  approved: 'Aprovado',
  rejected: 'Reprovado',
};
const PUB_LABEL: Record<Publication['status'], string> = {
  scheduled: 'Agendado',
  processing: 'Processando',
  published: 'Publicado',
  failed: 'Falhou',
};

const formatDuration = (sec: number | null) => {
  if (!sec) return '--:--';
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
};

const formatDate = (iso: string | null) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function App() {
  const [page, setPage] = useState<Page>('Aprovar');
  const [apTab, setApTab] = useState<ApTab>('all');
  const [apPage, setApPage] = useState(1);
  const [videos, setVideos] = useState<Video[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState({ all: 0, pending: 0, approved: 0, rejected: 0 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeVideo, setActiveVideo] = useState<Video | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [publications, setPublications] = useState<Publication[]>([]);
  const [settings, setSettings] = useState<Settings>({ autoApproveVideos: false });
  const [notice, setNotice] = useState<string | null>(null);
  const [pubPlatform, setPubPlatform] = useState<Platform>('instagram');
  const [pubCaption, setPubCaption] = useState('');
  const [pubDate, setPubDate] = useState('');

  const showToast = useCallback((msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((cur) => (cur === msg ? null : cur)), 3500);
  }, []);

  const refreshCounts = useCallback(async () => {
    try {
      const [all, pending, approved, rejected] = await Promise.all([
        listVideos({ page: 1, pageSize: 1 }),
        listVideos({ status: 'pending', page: 1, pageSize: 1 }),
        listVideos({ status: 'approved', page: 1, pageSize: 1 }),
        listVideos({ status: 'rejected', page: 1, pageSize: 1 }),
      ]);
      setCounts({
        all: all.total,
        pending: pending.total,
        approved: approved.total,
        rejected: rejected.total,
      });
    } catch {
      // ignore silently in count badge refresh
    }
  }, []);

  const loadVideos = useCallback(async () => {
    try {
      const res = await listVideos({
        status: apTab === 'all' ? '' : apTab,
        page: apPage,
        pageSize: PAGE_SIZE,
      });
      setVideos(res.videos);
      setTotal(res.total);
      if (res.videos.length && !res.videos.some((v) => v.id === selectedId)) {
        setSelectedId(res.videos[0].id);
      }
    } catch (e) {
      showToast((e as Error).message);
    }
  }, [apTab, apPage, selectedId, showToast]);

  const loadPublications = useCallback(async () => {
    try {
      const res = await listPublications({ page: 1, pageSize: 30 });
      setPublications(res.publications);
    } catch {
      // backend containers may not have /publications yet
    }
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const res = await getSettings();
      setSettings(res.settings);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadVideos();
    refreshCounts();
  }, [loadVideos, refreshCounts]);

  useEffect(() => {
    loadSettings();
    loadPublications();
    const timer = setInterval(loadPublications, 30_000);
    return () => clearInterval(timer);
  }, [loadSettings, loadPublications]);

  const openVideo = async (v: Video) => {
    setActiveVideo(v);
    setPreviewUrl('');
    setPubCaption(v.description || '');
    setPage('Vídeo');
    try {
      const { url } = await getVideoUrl(v.id, false);
      setPreviewUrl(url);
    } catch {
      showToast('Prévia indisponível (verifique o R2 no backend).');
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await approveVideo(id);
      showToast('Vídeo aprovado.');
      await Promise.all([loadVideos(), refreshCounts()]);
      if (activeVideo?.id === id) {
        setActiveVideo((cur) => (cur ? { ...cur, status: 'approved' } : null));
      }
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const handleReject = async (id: string) => {
    const reason = window.prompt('Motivo da reprovação (opcional):') ?? undefined;
    try {
      await rejectVideo(id, reason?.trim() || undefined);
      showToast('Vídeo reprovado.');
      await Promise.all([loadVideos(), refreshCounts()]);
      if (activeVideo?.id === id) {
        setActiveVideo((cur) => (cur ? { ...cur, status: 'rejected', rejectionReason: reason || null } : null));
      }
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const handleToggleAuto = async () => {
    const next = !settings.autoApproveVideos;
    try {
      const res = await updateSettings({ autoApproveVideos: next });
      setSettings(res.settings);
      showToast(next ? 'Autoaprovação ligada.' : 'Autoaprovação desligada.');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const handleSchedule = async (videoId: string) => {
    try {
      await createPublication(videoId, {
        platform: pubPlatform,
        caption: pubCaption.trim() || undefined,
        scheduledAt: pubDate ? new Date(pubDate).toISOString() : undefined,
      });
      showToast('Publicação agendada.');
      setPubDate('');
      await loadPublications();
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const handleCancelPub = async (id: string) => {
    try {
      await cancelPublication(id);
      showToast('Agendamento cancelado.');
      await loadPublications();
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const navItems: Page[] = ['Início', 'Aprovar', 'Calendário', 'Ajustes'];

  return (
    <div className="app">
      <header className="top">
        <button className="brand" onClick={() => setPage('Início')}>
          AI Hub Workflow
        </button>
        <span className="online">
          {USE_MOCK ? (
            <>
              Modo <strong>mock</strong> (VITE_USE_MOCK=true)
            </>
          ) : (
            <>
              Conectado em <strong>API v1</strong>
            </>
          )}
        </span>
      </header>

      <div className="layout">
        <aside>
          {navItems.map((item) => (
            <button
              key={item}
              className={`nav ${page === item || (page === 'Vídeo' && item === 'Aprovar') ? 'active' : ''}`}
              onClick={() => setPage(item)}
            >
              <span>{item}</span>
              {item === 'Aprovar' && counts.pending > 0 && <span className="count">{counts.pending}</span>}
            </button>
          ))}
        </aside>

        <main>
          <h1>{page}</h1>

          {page === 'Início' && (
            <>
              <p className="lead">
                Painel de revisão, aprovação e agendamento de vídeos para Instagram e TikTok.
              </p>
              <div className="grid-metrics">
                <div className="metric">
                  <small>Total de vídeos</small>
                  <strong>{counts.all}</strong>
                </div>
                <div className="metric">
                  <small>Pendentes</small>
                  <strong>{counts.pending}</strong>
                </div>
                <div className="metric">
                  <small>Aprovados</small>
                  <strong>{counts.approved}</strong>
                </div>
                <div className="metric">
                  <small>Publicações</small>
                  <strong>{publications.length}</strong>
                </div>
              </div>
              <div className="actions">
                <button className="btn primary" onClick={() => setPage('Aprovar')}>
                  Ir para aprovação
                </button>
                <button className="btn" onClick={() => setPage('Calendário')}>
                  Ver calendário
                </button>
              </div>
            </>
          )}

          {page === 'Aprovar' && (
            <>
              <div className="tabs" role="tablist">
                {(
                  [
                    ['all', 'Todos', counts.all],
                    ['pending', 'Pendentes', counts.pending],
                    ['approved', 'Aprovados', counts.approved],
                    ['rejected', 'Reprovados', counts.rejected],
                  ] as const
                ).map(([key, label, count]) => (
                  <button
                    key={key}
                    className={`tab ${apTab === key ? 'active' : ''}`}
                    onClick={() => {
                      setApTab(key);
                      setApPage(1);
                    }}
                  >
                    {label} <span className="badge">{count}</span>
                  </button>
                ))}
              </div>

              <div className="auto-bar">
                <div className="auto-left">
                  <button
                    className={`switch ${settings.autoApproveVideos ? 'on' : ''}`}
                    role="switch"
                    aria-checked={settings.autoApproveVideos}
                    aria-label="Autoaprovar vídeos"
                    onClick={handleToggleAuto}
                  />
                  <div>
                    <b>Autoaprovar</b>
                    <br />
                    <span className="small">
                      {settings.autoApproveVideos
                        ? 'Ligado. Novos vídeos enviados entram aprovados.'
                        : 'Desligado. Todos os vídeos passam pela sua revisão.'}
                    </span>
                  </div>
                </div>
              </div>

              {videos.length > 0 ? (
                <>
                  <div className="vgrid">
                    {videos.map((v, idx) => {
                      const tone = `t${(idx % 4) + 1}`;
                      const tagCls =
                        v.status === 'pending' ? 'warn' : v.status === 'approved' ? 'ok' : 'err';
                      return (
                        <article
                          key={v.id}
                          className={`vcard ${selectedId === v.id ? 'sel' : ''}`}
                          onClick={() => setSelectedId(v.id)}
                        >
                          <button
                            className={`vthumb ${tone}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              openVideo(v);
                            }}
                          >
                            <span className={`vstatus tag ${tagCls}`}>{STATUS_LABEL[v.status]}</span>
                            <span className="vplay">▶</span>
                            <span className="vdur">{formatDuration(v.durationSeconds)}</span>
                          </button>
                          <div className="vbody">
                            <div>
                              <button
                                className="vtitle"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openVideo(v);
                                }}
                              >
                                {v.title}
                              </button>
                              <span className="small">
                                Criado em {formatDate(v.createdAt)}
                              </span>
                            </div>
                            <div className="vactions">
                              {v.status === 'pending' ? (
                                <>
                                  <button
                                    className="btn-ok"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleApprove(v.id);
                                    }}
                                  >
                                    ✓ Aprovar
                                  </button>
                                  <button
                                    className="btn-no"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleReject(v.id);
                                    }}
                                  >
                                    ✕ Reprovar
                                  </button>
                                </>
                              ) : (
                                <button
                                  className="btn-ok"
                                  style={{ gridColumn: 'span 2' }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openVideo(v);
                                  }}
                                >
                                  Ver detalhes
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <div className="pager">
                    <button
                      className="btn"
                      disabled={apPage <= 1}
                      onClick={() => setApPage((p) => p - 1)}
                    >
                      ‹ Anterior
                    </button>
                    <span className="small">
                      Página {apPage} de {pages}
                    </span>
                    <button
                      className="btn"
                      disabled={apPage >= pages}
                      onClick={() => setApPage((p) => p + 1)}
                    >
                      Próxima ›
                    </button>
                  </div>
                </>
              ) : (
                <p className="lead">Nenhum vídeo nesta aba.</p>
              )}
            </>
          )}

          {page === 'Vídeo' && activeVideo && (
            <div className="split">
              <div className="player-box">
                {previewUrl ? (
                  <video src={previewUrl} controls />
                ) : (
                  <div style={{ textAlign: 'center', padding: 20 }}>
                    <div style={{ fontSize: 42, marginBottom: 8 }}>▶</div>
                    <span className="small">
                      {USE_MOCK ? 'Prévia mock (MP4 real vem do R2)' : 'Carregando prévia...'}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <span className={`tag ${activeVideo.status === 'approved' ? 'ok' : activeVideo.status === 'rejected' ? 'err' : 'warn'}`}>
                  {STATUS_LABEL[activeVideo.status]}
                </span>
                <h2 style={{ marginTop: 10 }}>{activeVideo.title}</h2>
                <p className="muted">{activeVideo.description || 'Sem descrição.'}</p>
                <p className="small">
                  Duração: {formatDuration(activeVideo.durationSeconds)} · Criado em{' '}
                  {formatDate(activeVideo.createdAt)}
                </p>
                {activeVideo.rejectionReason && (
                  <p className="small" style={{ color: '#f3a3a3' }}>
                    Motivo da reprovação: {activeVideo.rejectionReason}
                  </p>
                )}

                <div className="actions">
                  {activeVideo.status === 'pending' && (
                    <>
                      <button className="btn primary" onClick={() => handleApprove(activeVideo.id)}>
                        ✓ Aprovar
                      </button>
                      <button className="btn" onClick={() => handleReject(activeVideo.id)}>
                        ✕ Reprovar
                      </button>
                    </>
                  )}
                  <button className="btn" onClick={() => setPage('Aprovar')}>
                    Voltar
                  </button>
                </div>

                {activeVideo.status === 'approved' && (
                  <div className="card" style={{ marginTop: 22 }}>
                    <h3>Agendar publicação</h3>
                    <div className="row" style={{ marginTop: 10 }}>
                      <select
                        className="field"
                        value={pubPlatform}
                        onChange={(e) => setPubPlatform(e.target.value as Platform)}
                      >
                        <option value="instagram">Instagram</option>
                        <option value="tiktok">TikTok</option>
                      </select>
                      <input
                        type="datetime-local"
                        className="field"
                        value={pubDate}
                        onChange={(e) => setPubDate(e.target.value)}
                      />
                    </div>
                    <input
                      className="field"
                      style={{ width: '100%', marginTop: 10 }}
                      placeholder="Legenda da publicação (opcional)"
                      value={pubCaption}
                      onChange={(e) => setPubCaption(e.target.value)}
                    />
                    <div className="actions">
                      <button className="btn primary" onClick={() => handleSchedule(activeVideo.id)}>
                        Agendar em {pubPlatform === 'instagram' ? 'Instagram' : 'TikTok'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {page === 'Calendário' && (
            <>
              <p className="lead">
                Publicações agendadas e realizadas. Atualização automática a cada 30 segundos.
              </p>
              {publications.length > 0 ? (
                <div className="list">
                  {publications.map((p) => (
                    <div key={p.id} className="item row">
                      <div>
                        <b>{p.platform === 'instagram' ? 'Instagram' : 'TikTok'}</b>
                        <br />
                        <span className="small">
                          {p.caption || `Vídeo ${p.videoId.slice(0, 8)}`} · {formatDate(p.scheduledAt)}
                        </span>
                      </div>
                      <div className="row">
                        <span
                          className={`tag ${
                            p.status === 'published'
                              ? 'ok'
                              : p.status === 'failed'
                                ? 'err'
                                : 'blue'
                          }`}
                        >
                          {PUB_LABEL[p.status]}
                        </span>
                        {p.status === 'scheduled' && (
                          <button className="btn" onClick={() => handleCancelPub(p.id)}>
                            Cancelar
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">Nenhuma publicação registrada.</p>
              )}
            </>
          )}

          {page === 'Ajustes' && (
            <div className="card" style={{ maxWidth: 560 }}>
              <h3>Configurações da API</h3>
              <div className="auto-bar" style={{ marginTop: 14, marginBottom: 0 }}>
                <div className="auto-left">
                  <button
                    className={`switch ${settings.autoApproveVideos ? 'on' : ''}`}
                    role="switch"
                    aria-checked={settings.autoApproveVideos}
                    aria-label="Autoaprovar vídeos"
                    onClick={handleToggleAuto}
                  />
                  <div>
                    <b>Autoaprovar vídeos</b>
                    <br />
                    <span className="small">PATCH /settings — autoApproveVideos</span>
                  </div>
                </div>
              </div>
              {USE_MOCK && (
                <div className="actions">
                  <button
                    className="btn"
                    onClick={() => {
                      resetMockData();
                      loadVideos();
                      loadPublications();
                      loadSettings();
                      refreshCounts();
                      showToast('Dados mock restaurados.');
                    }}
                  >
                    Restaurar dados de demonstração
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="footer">
            AI Hub Workflow — Frontend conectado ao contrato /api/v1 (polling de publicações: 30s).
          </div>
        </main>
      </div>

      {notice && (
        <div className="notice" role="status">
          {notice}
        </div>
      )}
    </div>
  );
}
