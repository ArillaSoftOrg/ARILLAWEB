'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useTransition } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import {
  getCampaignBars,
  deleteCampaignBar,
  toggleCampaignBar,
  type CampaignBarSummary,
} from '@/lib/announcement-actions';
import CampaignForm from '@/components/admin/campaign-banner/CampaignForm';
import { C } from '@/components/admin/campaign-banner/controls';

type ViewState = { view: 'list' } | { view: 'form'; editingId: string | null };

const formatDate = (iso: string | null): string => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function AnnouncementsPage() {
  const [viewState, setViewState] = useState<ViewState>({ view: 'list' });
  const [bars, setBars] = useState<CampaignBarSummary[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [isPendingDelete, startDeleteTransition] = useTransition();
  const [isPendingToggle, startToggleTransition] = useTransition();

  const loadList = () => {
    setLoadingList(true);
    setListError(null);
    getCampaignBars()
      .then((data) => setBars(data))
      .catch(() => setListError('Kampanyalar yüklenemedi.'))
      .finally(() => setLoadingList(false));
  };

  useEffect(() => {
    loadList();
  }, []);

  const handleToggle = (id: string, currentEnabled: boolean) => {
    setTogglingId(id);
    startToggleTransition(async () => {
      await toggleCampaignBar(id, !currentEnabled);
      loadList();
      setTogglingId(null);
    });
  };

  const handleDeleteConfirm = (id: string) => {
    startDeleteTransition(async () => {
      await deleteCampaignBar(id);
      setDeleteConfirm(null);
      loadList();
    });
  };

  const goToForm = (editingId: string | null) => setViewState({ view: 'form', editingId });
  const goToList = () => {
    setViewState({ view: 'list' });
    loadList();
  };

  if (viewState.view === 'form') {
    return <CampaignForm editingId={viewState.editingId} onSaved={goToList} onCancel={goToList} />;
  }

  const primaryBtn = 'flex items-center gap-2 px-5 h-10 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90';

  return (
    <div className="min-h-screen p-6 lg:p-10" style={{ background: C.page }}>
      <div className="max-w-5xl mx-auto">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold mb-1" style={{ color: C.ink }}>
              Duyurular & Kampanya Çubuğu
            </h1>
            <p className="text-sm" style={{ color: C.muted }}>
              Site genelinde gösterilecek kampanya çubuklarını yönetin. Düzenleme ekranında kampanya analitiği de bulunur.
            </p>
          </div>
          <button onClick={() => goToForm(null)} className={primaryBtn} style={{ background: C.ink, color: '#fff' }}>
            <Plus size={18} />
            Yeni Kampanya
          </button>
        </div>

        {loadingList ? (
          <div className="p-8 text-center rounded-xl" style={{ background: '#fff', border: `1px solid ${C.border}`, color: C.muted }}>
            Yükleniyor...
          </div>
        ) : listError ? (
          <div className="p-8 text-center rounded-xl" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#7f1d1d' }}>
            {listError}{' '}
            <button onClick={loadList} className="underline font-semibold">
              Tekrar dene
            </button>
          </div>
        ) : bars.length === 0 ? (
          <div className="p-12 text-center rounded-xl" style={{ background: '#fff', border: `1px solid ${C.border}` }}>
            <p className="text-lg font-medium mb-2" style={{ color: C.ink }}>
              Henüz kampanya yok
            </p>
            <p className="mb-6 text-sm" style={{ color: C.muted }}>
              İlk kampanya çubuğunuzu oluşturmak için &quot;Yeni Kampanya&quot; butonuna tıklayın.
            </p>
            <button onClick={() => goToForm(null)} className={`${primaryBtn} mx-auto`} style={{ background: C.ink, color: '#fff' }}>
              <Plus size={18} />
              Yeni Kampanya
            </button>
          </div>
        ) : (
          <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${C.border}` }}>
            <table className="w-full">
              <thead>
                <tr style={{ background: '#f1f0ec' }}>
                  <th className="text-left px-5 py-3 text-xs font-semibold" style={{ color: C.muted }}>Kampanya Adı</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold" style={{ color: C.muted }}>Durum</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold" style={{ color: C.muted }}>Öncelik</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold hidden lg:table-cell" style={{ color: C.muted }}>Başlangıç</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold hidden lg:table-cell" style={{ color: C.muted }}>Bitiş</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold" style={{ color: C.muted }}>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {bars.map((bar, idx) => (
                  <React.Fragment key={bar.id}>
                    <tr style={{ background: '#fff', borderTop: idx > 0 ? `1px solid ${C.border}` : undefined }}>
                      <td className="px-5 py-4">
                        <span className="font-medium" style={{ color: C.ink }}>{bar.name}</span>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <button
                          role="switch"
                          aria-checked={bar.enabled}
                          aria-label={`${bar.name} ${bar.enabled ? 'aktif' : 'pasif'}`}
                          onClick={() => handleToggle(bar.id, bar.enabled)}
                          disabled={togglingId === bar.id || isPendingToggle}
                          className="relative inline-flex items-center w-11 h-6 rounded-full transition-colors focus:outline-none focus-visible:ring-2 disabled:opacity-60"
                          style={{ background: bar.enabled ? C.ink : '#cbd5e1', '--tw-ring-color': C.ink } as React.CSSProperties}
                          title={bar.enabled ? 'Aktif — kapat' : 'Pasif — aç'}
                        >
                          <span
                            className="inline-block w-4 h-4 rounded-full shadow transition-transform"
                            style={{ background: bar.enabled ? C.accent : '#fff', transform: bar.enabled ? 'translateX(24px)' : 'translateX(4px)' }}
                          />
                        </button>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <span className="text-sm font-mono" style={{ color: C.muted }}>{bar.priority}</span>
                      </td>
                      <td className="px-4 py-4 hidden lg:table-cell">
                        <span className="text-sm" style={{ color: C.muted }}>{formatDate(bar.startsAt)}</span>
                      </td>
                      <td className="px-4 py-4 hidden lg:table-cell">
                        <span className="text-sm" style={{ color: C.muted }}>{formatDate(bar.expiresAt)}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => goToForm(bar.id)}
                            className="flex items-center gap-1.5 px-3 h-8 rounded-lg text-sm font-medium hover:opacity-80"
                            style={{ background: C.page, color: C.ink, border: `1px solid ${C.border}` }}
                          >
                            <Pencil size={14} />
                            Düzenle
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(bar.id)}
                            className="flex items-center gap-1.5 px-3 h-8 rounded-lg text-sm font-medium hover:opacity-80"
                            style={{ background: '#fee2e2', color: '#b91c1c' }}
                          >
                            <Trash2 size={14} />
                            Sil
                          </button>
                        </div>
                      </td>
                    </tr>

                    {deleteConfirm === bar.id && (
                      <tr style={{ background: '#fef2f2', borderTop: '1px solid #fecaca' }}>
                        <td colSpan={6} className="px-5 py-4">
                          <div className="flex items-center gap-4">
                            <span className="text-sm font-medium" style={{ color: '#7f1d1d' }}>
                              <strong>{bar.name}</strong> kampanyasını silmek istediğinizden emin misiniz?
                            </span>
                            <div className="flex gap-2 ml-auto">
                              <button
                                onClick={() => setDeleteConfirm(null)}
                                className="px-3 h-8 rounded-lg text-sm font-medium"
                                style={{ background: '#fff', color: C.text, border: `1px solid ${C.border}` }}
                              >
                                İptal
                              </button>
                              <button
                                onClick={() => handleDeleteConfirm(bar.id)}
                                disabled={isPendingDelete}
                                className="px-3 h-8 rounded-lg text-sm font-semibold disabled:opacity-60"
                                style={{ background: '#dc2626', color: '#fff' }}
                              >
                                {isPendingDelete ? 'Siliniyor...' : 'Sil'}
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
