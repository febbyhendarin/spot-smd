'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/app-store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Settings, Save, RefreshCw, Eye, Smartphone, Building2, Image as ImageIcon, MessageCircle, Globe, Upload, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface SettingsMap {
  [key: string]: string;
}

export function AdminSettings() {
  const { setAppSettings } = useAppStore();

  const [settings, setSettings] = useState<SettingsMap>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form values
  const [appName, setAppName] = useState('');
  const [slogan, setSlogan] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [logo, setLogo] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [logoUploading, setLogoUploading] = useState(false);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('File harus berupa gambar'); return; }
    if (file.size > 500 * 1024) { toast.error('Ukuran file maks 500KB'); return; }

    setLogoUploading(true);
    try {
      const compressed = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX = 200;
            let w = img.width, h = img.height;
            if (w > MAX || h > MAX) {
              if (w > h) { h = Math.round(h * MAX / w); w = MAX; }
              else { w = Math.round(w * MAX / h); h = MAX; }
            }
            canvas.width = w; canvas.height = h;
            canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL('image/jpeg', 0.8));
          };
          img.onerror = reject;
          img.src = reader.result as string;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      setLogo(compressed);
      toast.success('Logo berhasil diupload');
    } catch {
      toast.error('Gagal mengupload logo');
    } finally {
      setLogoUploading(false);
      e.target.value = '';
    }
  };

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      const result = await api.get<SettingsMap>('/settings');
      setSettings(result);
      setAppName(result.app_name || result.appName || 'SPOT');
      setSlogan(result.slogan || '');
      setCompanyName(result.company_name || result.companyName || '');
      setLogo(result.logo || '');
      setWhatsapp(result.whatsapp || '');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuat pengaturan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSave = async () => {
    if (!appName.trim()) { toast.error('Nama aplikasi wajib diisi'); return; }
    if (!companyName.trim()) { toast.error('Nama perusahaan wajib diisi'); return; }

    setSaving(true);
    try {
      const newSettings: SettingsMap = {
        app_name: appName.trim(),
        slogan: slogan.trim(),
        company_name: companyName.trim(),
        logo: logo.trim(),
        whatsapp: whatsapp.trim(),
      };

      const res = await api.put<{ message: string; settings: SettingsMap }>('/settings', { settings: newSettings });

      // Update store using fresh values from API response
      const fresh = res.settings;
      setAppSettings({
        appName: fresh.app_name || newSettings.app_name,
        slogan: fresh.slogan || newSettings.slogan,
        companyName: fresh.company_name || newSettings.company_name,
        logo: fresh.logo || newSettings.logo,
        whatsapp: fresh.whatsapp || newSettings.whatsapp,
        driverCommission: parseFloat(fresh.driver_commission || fresh.driverCommission || settings.driver_commission || '0'),
        merchantCommission: parseFloat(fresh.merchant_commission || fresh.merchantCommission || settings.merchant_commission || '0'),
        taxRate: parseFloat(fresh.tax_rate || fresh.taxRate || settings.tax_rate || '0'),
        serviceFeeRate: parseFloat(fresh.service_fee_rate || settings.service_fee_rate || '0'),
      });

      toast.success('Pengaturan berhasil disimpan');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Pengaturan Aplikasi</h1>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card><CardContent className="p-6 space-y-4">
            {Array.from({ length: 5 }).map((_, i) => <div key={i}><Skeleton className="h-4 w-32 mb-2" /><Skeleton className="h-10 w-full" /></div>)}
          </CardContent></Card>
          <Card><CardContent className="p-6"><Skeleton className="h-48 w-full" /></CardContent></Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Pengaturan Aplikasi</h1>
          <p className="text-sm text-muted-foreground mt-1">Konfigurasi dasar aplikasi SPOT</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchSettings}>
          <RefreshCw className="h-4 w-4 mr-1" /> Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Settings Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* App Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="bg-orange-50 p-2 rounded-lg"><Globe className="h-5 w-5 text-orange-600" /></div>
                Informasi Aplikasi
              </CardTitle>
              <CardDescription>Informasi dasar yang ditampilkan di aplikasi</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="app-name">Nama Aplikasi</Label>
                <div className="relative mt-1">
                  <Settings className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="app-name"
                    placeholder="SPOT"
                    value={appName}
                    onChange={e => setAppName(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">Nama yang ditampilkan di header dan judul aplikasi</p>
              </div>

              <div>
                <Label htmlFor="slogan">Slogan</Label>
                <div className="relative mt-1">
                  <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="slogan"
                    placeholder="Semua Kebutuhan Kuliner & Kurir Dalam Satu Aplikasi"
                    value={slogan}
                    onChange={e => setSlogan(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">Slogan tagline yang ditampilkan di halaman utama</p>
              </div>

              <Separator />

              <div>
                <Label htmlFor="company-name">Nama Perusahaan</Label>
                <div className="relative mt-1">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="company-name"
                    placeholder="SPOT Technology"
                    value={companyName}
                    onChange={e => setCompanyName(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">Nama perusahaan resmi yang ditampilkan di halaman legal</p>
              </div>
            </CardContent>
          </Card>

          {/* Branding */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="bg-purple-50 p-2 rounded-lg"><ImageIcon className="h-5 w-5 text-purple-600" /></div>
                Branding
              </CardTitle>
              <CardDescription>Logo dan identitas visual aplikasi</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Upload Logo</Label>
                <div className="mt-2 flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden bg-gray-50 flex-shrink-0">
                    {logo ? (
                      <img src={logo} alt="Logo" className="w-full h-full object-contain p-1" />
                    ) : (
                      <ImageIcon className="h-6 w-6 text-gray-300" />
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="cursor-pointer">
                      <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} disabled={logoUploading} />
                      <Button type="button" variant="outline" size="sm" asChild>
                        <span>
                          {logoUploading ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Upload className="h-3.5 w-3.5 mr-1.5" />}
                          {logo ? 'Ganti Logo' : 'Upload Logo'}
                        </span>
                      </Button>
                    </label>
                    {logo && (
                      <Button type="button" variant="ghost" size="sm" className="text-red-500 h-7 text-xs" onClick={() => setLogo('')}>
                        <X className="h-3 w-3 mr-1" /> Hapus
                      </Button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">Logo akan di-resize otomatis (max 200px, JPEG). Maks 500KB.</p>
              </div>
            </CardContent>
          </Card>

          {/* Contact */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="bg-emerald-50 p-2 rounded-lg"><Smartphone className="h-5 w-5 text-emerald-600" /></div>
                Kontak
              </CardTitle>
              <CardDescription>Informasi kontak untuk customer support</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="whatsapp">Nomor WhatsApp (opsional)</Label>
                <div className="relative mt-1">
                  <Smartphone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="whatsapp"
                    placeholder="6281234567890"
                    value={whatsapp}
                    onChange={e => setWhatsapp(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Nomor WhatsApp untuk customer support. Gunakan format internasional tanpa + (contoh: 6281234567890)
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Save Button */}
          <Card>
            <CardContent className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground">Perubahan akan langsung berlaku di seluruh aplikasi.</p>
              <Button onClick={handleSave} disabled={saving} className="w-full sm:w-auto">
                {saving ? (
                  <><RefreshCw className="h-4 w-4 mr-2 animate-spin" /> Menyimpan...</>
                ) : (
                  <><Save className="h-4 w-4 mr-2" /> Simpan Pengaturan</>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Preview */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Preview
              </CardTitle>
              <CardDescription>Tampilan preview pengaturan saat ini</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* App Header Preview */}
              <div>
                <p className="text-xs text-muted-foreground mb-2">Header Aplikasi</p>
                <div className="bg-white border rounded-xl p-4 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center flex-shrink-0">
                      {logo ? (
                        <img src={logo} alt="Logo" className="w-6 h-6 rounded object-contain" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                      ) : (
                        <span className="text-white font-bold text-sm">{appName.charAt(0) || 'S'}</span>
                      )}
                    </div>
                    <div>
                      <span className="font-bold text-lg text-orange-600">{appName || 'SPOT'}</span>
                      <p className="text-xs text-muted-foreground line-clamp-1">{slogan || 'Belum ada slogan'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Landing Page Preview */}
              <div>
                <p className="text-xs text-muted-foreground mb-2">Halaman Utama</p>
                <div className="bg-gradient-to-b from-orange-600 to-orange-700 rounded-xl p-4 text-white">
                  <div className="flex items-center gap-2 mb-2">
                    {logo ? (
                      <img src={logo} alt="Logo" className="w-6 h-6 rounded object-contain" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                    ) : (
                      <div className="w-6 h-6 bg-white rounded-lg flex items-center justify-center">
                        <span className="text-orange-600 font-bold text-xs">{appName.charAt(0) || 'S'}</span>
                      </div>
                    )}
                    <span className="font-bold">{appName || 'SPOT'}</span>
                  </div>
                  <h2 className="text-xl font-bold mb-1">{appName || 'SPOT'}</h2>
                  <p className="text-orange-100 text-sm">{slogan || 'Belum ada slogan'}</p>
                </div>
              </div>

              {/* Info Summary */}
              <div>
                <p className="text-xs text-muted-foreground mb-2">Ringkasan</p>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm p-2 bg-gray-50 rounded-lg">
                    <span className="text-muted-foreground">Nama</span>
                    <span className="font-medium">{appName || '-'}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm p-2 bg-gray-50 rounded-lg">
                    <span className="text-muted-foreground">Slogan</span>
                    <span className="font-medium text-right max-w-[60%] truncate">{slogan || '-'}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm p-2 bg-gray-50 rounded-lg">
                    <span className="text-muted-foreground">Perusahaan</span>
                    <span className="font-medium">{companyName || '-'}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm p-2 bg-gray-50 rounded-lg">
                    <span className="text-muted-foreground">WhatsApp</span>
                    <span className="font-medium">{whatsapp || <span className="text-muted-foreground">Tidak diatur</span>}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm p-2 bg-gray-50 rounded-lg">
                    <span className="text-muted-foreground">Logo</span>
                    <span className="font-medium">
                      {logo ? (
                        <span className="text-emerald-600">✓ Ada</span>
                      ) : (
                        <span className="text-muted-foreground">Tidak ada</span>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
