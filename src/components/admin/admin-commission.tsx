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
import { DollarSign, Receipt, Info, Save, RefreshCw, Bike, Store, Calculator } from 'lucide-react';
import { toast } from 'sonner';

interface SettingsMap {
  [key: string]: string;
}

export function AdminCommission() {
  const { setAppSettings } = useAppStore();
  const [settings, setSettings] = useState<SettingsMap>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form values - Flat per transaction (Rp)
  const [driverCommission, setDriverCommission] = useState('');
  const [merchantCommission, setMerchantCommission] = useState('');
  const [taxRate, setTaxRate] = useState('');
  const [serviceFee, setServiceFee] = useState('');

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      const result = await api.get<SettingsMap>('/settings');
      setSettings(result);
      setDriverCommission(result.driver_commission || result.driverCommission || '2000');
      setMerchantCommission(result.merchant_commission || result.merchantCommission || '1500');
      setTaxRate(result.tax_rate || result.taxRate || '10');
      setServiceFee(result.service_fee_rate || '5');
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
    const dc = parseFloat(driverCommission);
    const mc = parseFloat(merchantCommission);
    const tr = parseFloat(taxRate);
    const sf = parseFloat(serviceFee);

    if (isNaN(dc) || dc < 0) { toast.error('Komisi driver harus bernilai positif'); return; }
    if (isNaN(mc) || mc < 0) { toast.error('Komisi merchant harus bernilai positif'); return; }
    if (isNaN(tr) || tr < 0 || tr > 100) { toast.error('Pajak harus antara 0-100%'); return; }
    if (isNaN(sf) || sf < 0) { toast.error('Biaya layanan harus bernilai positif (Rp)'); return; }

    setSaving(true);
    try {
      const res = await api.put<{ message: string; settings: SettingsMap }>('/settings', {
        settings: {
          driver_commission: String(dc),
          merchant_commission: String(mc),
          tax_rate: String(tr),
          service_fee_rate: String(sf),
        },
      });

      // Update store with fresh values from API
      const fresh = res.settings;
      setAppSettings({
        appName: fresh.app_name || '',
        slogan: fresh.slogan || '',
        companyName: fresh.company_name || '',
        logo: fresh.logo || '',
        whatsapp: fresh.whatsapp || '',
        driverCommission: parseFloat(fresh.driver_commission || String(dc)),
        merchantCommission: parseFloat(fresh.merchant_commission || String(mc)),
        taxRate: parseFloat(fresh.tax_rate || String(tr)),
        serviceFeeRate: parseFloat(fresh.service_fee_rate || String(sf)),
      });

      toast.success('Pengaturan komisi & biaya berhasil disimpan');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Komisi & Biaya</h1>
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-4 w-40 mb-4" /><Skeleton className="h-10 w-full" /></CardContent></Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Komisi & Biaya</h1>
          <p className="text-sm text-muted-foreground mt-1">Atur komisi flat per transaksi dan biaya layanan platform</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchSettings}>
          <RefreshCw className="h-4 w-4 mr-1" /> Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Commission Settings - Flat per Transaction */}
        <div className="space-y-6">
          {/* Driver Commission */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="bg-emerald-50 p-2 rounded-lg"><Bike className="h-5 w-5 text-emerald-600" /></div>
                Komisi Driver
              </CardTitle>
              <CardDescription>Biaya flat yang dipotong dari saldo wallet driver setiap transaksi selesai</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="driver-commission">Komisi per Transaksi (Rp)</Label>
                <div className="relative mt-1">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="driver-commission"
                    type="number"
                    min="0"
                    step="500"
                    value={driverCommission}
                    onChange={e => setDriverCommission(e.target.value)}
                    className="pl-9"
                    placeholder="2000"
                  />
                </div>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg text-sm text-muted-foreground flex items-start gap-2">
                <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span>Komisi flat dipotong dari saldo wallet driver setiap pesanan selesai. Contoh: ongkir Rp 10.000 masuk ke wallet driver, lalu dipotong Rp 2.000 untuk platform. Saldo driver bertambah Rp 8.000.</span>
              </div>
              {driverCommission && parseFloat(driverCommission) > 0 && (
                <div className="bg-emerald-50 p-3 rounded-lg">
                  <p className="text-sm text-muted-foreground">Contoh (ongkir Rp 10.000):</p>
                  <p className="text-sm font-semibold text-emerald-700 mt-1">
                    Masuk wallet: +{fmtRp(10000)} → Potong platform: -{fmtRp(parseFloat(driverCommission))} → Bersih driver: {fmtRp(10000 - parseFloat(driverCommission))}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Merchant Commission */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="bg-purple-50 p-2 rounded-lg"><Store className="h-5 w-5 text-purple-600" /></div>
                Komisi Merchant
              </CardTitle>
              <CardDescription>Biaya flat yang dipotong dari saldo wallet merchant setiap transaksi selesai</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="merchant-commission">Komisi per Transaksi (Rp)</Label>
                <div className="relative mt-1">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="merchant-commission"
                    type="number"
                    min="0"
                    step="500"
                    value={merchantCommission}
                    onChange={e => setMerchantCommission(e.target.value)}
                    className="pl-9"
                    placeholder="1500"
                  />
                </div>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg text-sm text-muted-foreground flex items-start gap-2">
                <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span>Komisi flat dipotong dari saldo wallet merchant setiap pesanan selesai. Contoh: subtotal Rp 50.000 masuk ke wallet merchant, lalu dipotong Rp 1.500 untuk platform. Saldo merchant bertambah Rp 48.500.</span>
              </div>
              {merchantCommission && parseFloat(merchantCommission) > 0 && (
                <div className="bg-purple-50 p-3 rounded-lg">
                  <p className="text-sm text-muted-foreground">Contoh (subtotal Rp 50.000):</p>
                  <p className="text-sm font-semibold text-purple-700 mt-1">
                    Masuk wallet: +{fmtRp(50000)} → Potong platform: -{fmtRp(parseFloat(merchantCommission))} → Bersih merchant: {fmtRp(50000 - parseFloat(merchantCommission))}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Fee Settings */}
        <div className="space-y-6">
          {/* Tax Rate */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="bg-amber-50 p-2 rounded-lg"><Calculator className="h-5 w-5 text-amber-600" /></div>
                Pajak (PPN)
              </CardTitle>
              <CardDescription>Tarif pajak persentase yang ditambahkan ke setiap pesanan</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="tax-rate">Tarif Pajak (%)</Label>
                <div className="relative mt-1">
                  <Calculator className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="tax-rate"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={taxRate}
                    onChange={e => setTaxRate(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg text-sm text-muted-foreground flex items-start gap-2">
                <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span>Pajak dihitung dari subtotal pesanan dan dibebankan kepada pelanggan. Standar PPN Indonesia adalah 11%.</span>
              </div>
              {taxRate && parseFloat(taxRate) > 0 && (
                <div className="bg-amber-50 p-3 rounded-lg">
                  <p className="text-sm text-muted-foreground">Contoh perhitungan (subtotal Rp 50.000):</p>
                  <p className="text-sm font-semibold text-amber-700 mt-1">
                    Pajak: {fmtRp(parseFloat(taxRate) / 100 * 50000)}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Service Fee */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="bg-orange-50 p-2 rounded-lg"><Receipt className="h-5 w-5 text-orange-600" /></div>
                Biaya Layanan
              </CardTitle>
              <CardDescription>Biaya layanan flat yang ditambahkan ke setiap pesanan</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="service-fee">Biaya Layanan per Transaksi (Rp)</Label>
                <div className="relative mt-1">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="service-fee"
                    type="number"
                    min="0"
                    step="500"
                    value={serviceFee}
                    onChange={e => setServiceFee(e.target.value)}
                    className="pl-9"
                    placeholder="2500"
                  />
                </div>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg text-sm text-muted-foreground flex items-start gap-2">
                <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span>Biaya layanan flat ditambahkan ke setiap pesanan sebagai pendapatan langsung platform. Nilai yang sama dikenakan ke semua pesanan.</span>
              </div>
              {serviceFee && parseFloat(serviceFee) > 0 && (
                <div className="bg-orange-50 p-3 rounded-lg">
                  <p className="text-sm text-muted-foreground">Contoh (subtotal Rp 50.000):</p>
                  <p className="text-sm font-semibold text-orange-700 mt-1">
                    Biaya Layanan: {fmtRp(parseFloat(serviceFee))} (flat per transaksi)
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Save Button */}
      <Card>
        <CardContent className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">Pastikan semua nilai sudah benar sebelum menyimpan. Perubahan akan berlaku untuk pesanan baru.</p>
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
  );
}

function fmtRp(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
