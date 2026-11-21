import ServiceLinkGrid from '@/components/services/ServiceLinkGrid';

const ALL_PRODUCTS = [
  {
    title: 'QR Menü Sistemi',
    description: 'Restoran ve kafeler için dijital QR menü çözümü.',
    href: '/sektorel-yazilimlar/qr-menu',
  },
  {
    title: 'Online Randevu Sistemi',
    description: 'İşletmeler için online randevu yönetimi ve müşteri takibi.',
    href: '/sektorel-yazilimlar/randevu-sistemi',
  },
  {
    title: 'Kuaför Randevu Sistemi',
    description: 'Kuaför ve berber salonlarına özel randevu yönetimi.',
    href: '/sektorel-yazilimlar/randevu-sistemi/kuafor-randevu-sistemi',
  },
  {
    title: 'Klinik Randevu Sistemi',
    description: 'Klinik ve sağlık kurumları için hasta randevu takibi.',
    href: '/sektorel-yazilimlar/randevu-sistemi/klinik-randevu-sistemi',
  },
  {
    title: 'Güzellik Merkezi Randevu Sistemi',
    description: 'Spa ve güzellik merkezleri için hizmet ve terapis yönetimi.',
    href: '/sektorel-yazilimlar/randevu-sistemi/guzellik-merkezi-randevu-sistemi',
  },
];

interface Props {
  currentHref: string;
}

export default function SektorelCrossLinks({ currentHref }: Props) {
  const items = ALL_PRODUCTS.filter((p) => p.href !== currentHref).map((p) => ({ ...p, key: p.href }));

  return (
    <ServiceLinkGrid
      title="Diğer Sektörel Yazılımlar"
      description="İşletmenizin farklı ihtiyaçları için diğer çözümlerimizi inceleyin."
      items={items}
      linkLabel="İncele"
      columns={3}
      tone="warm"
      size="md"
    />
  );
}
