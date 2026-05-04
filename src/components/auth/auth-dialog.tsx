'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAppStore } from '@/store/app-store';
import { api } from '@/lib/api';
import type { ZoneCity } from '@/lib/types';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface AuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: 'login' | 'register';
  defaultRole?: string;
}

export function AuthDialog({ open, onOpenChange, defaultTab = 'login', defaultRole = 'CUSTOMER' }: AuthDialogProps) {
  const [tab, setTab] = useState(defaultTab);
  const [loading, setLoading] = useState(false);
  const [zones, setZones] = useState<ZoneCity[]>([]);
  const { login, appSettings } = useAppStore();
  const appName = appSettings?.appName || 'SPOT';

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({
    email: '', password: '', confirmPassword: '', name: '', phone: '',
    role: defaultRole, zoneCityId: '', address: '',
    merchantName: '', description: '', vehicleType: 'motorcycle', vehiclePlate: '',
  });

  // Fetch zones when register tab opens
  const handleTabChange = async (t: string) => {
    setTab(t as 'login' | 'register');
    if (t === 'register' && zones.length === 0) {
      try {
        const data = await api.get<ZoneCity[]>('/zones');
        setZones(data);
      } catch {}
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api.post<{ user: any; token: string }>('/auth/login', loginForm);
      login(data.user, data.token);
      onOpenChange(false);
      toast.success(`Selamat datang, ${data.user.name}!`);
    } catch (err: any) {
      toast.error(err.message || 'Login gagal');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (registerForm.password !== registerForm.confirmPassword) {
      toast.error('Password tidak cocok');
      return;
    }
    if (registerForm.password.length < 6) {
      toast.error('Password minimal 6 karakter');
      return;
    }
    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        email: registerForm.email,
        password: registerForm.password,
        name: registerForm.name,
        phone: registerForm.phone,
        role: registerForm.role,
        zoneCityId: registerForm.zoneCityId || undefined,
        address: registerForm.address || undefined,
      };
      if (registerForm.role === 'MERCHANT') {
        payload.merchantName = registerForm.merchantName;
        payload.description = registerForm.description;
      }
      if (registerForm.role === 'DRIVER') {
        payload.vehicleType = registerForm.vehicleType;
        payload.vehiclePlate = registerForm.vehiclePlate;
      }
      const data = await api.post<{ user: any; token: string }>('/auth/register', payload);
      login(data.user, data.token);
      onOpenChange(false);
      toast.success('Registrasi berhasil!');
    } catch (err: any) {
      toast.error(err.message || 'Registrasi gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-blue-600">{appName}</DialogTitle>
          <DialogDescription>
            {tab === 'login' ? 'Masuk ke akun Anda' : 'Buat akun baru'}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={handleTabChange}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Masuk</TabsTrigger>
            <TabsTrigger value="register">Daftar</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <form onSubmit={handleLogin} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" placeholder="email@contoh.com" value={loginForm.email} onChange={e => setLoginForm({ ...loginForm, email: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>Password</Label>
                <Input type="password" placeholder="••••••••" value={loginForm.password} onChange={e => setLoginForm({ ...loginForm, password: e.target.value })} required />
              </div>
              <Button type="submit" className="w-full bg-orange-500 hover:bg-orange-600" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Masuk
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="register">
            <form onSubmit={handleRegister} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Daftar Sebagai</Label>
                <Select value={registerForm.role} onValueChange={v => setRegisterForm({ ...registerForm, role: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CUSTOMER">Customer</SelectItem>
                    <SelectItem value="MERCHANT">Merchant</SelectItem>
                    <SelectItem value="DRIVER">Driver</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Nama Lengkap</Label>
                <Input placeholder="Nama Anda" value={registerForm.name} onChange={e => setRegisterForm({ ...registerForm, name: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" placeholder="email@contoh.com" value={registerForm.email} onChange={e => setRegisterForm({ ...registerForm, email: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>No. Telepon</Label>
                <Input placeholder="08xxxxxxxxxx" value={registerForm.phone} onChange={e => setRegisterForm({ ...registerForm, phone: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Kota / Zona</Label>
                <Select value={registerForm.zoneCityId} onValueChange={v => setRegisterForm({ ...registerForm, zoneCityId: v })}>
                  <SelectTrigger><SelectValue placeholder="Pilih Kota" /></SelectTrigger>
                  <SelectContent>
                    {zones.map(z => <SelectItem key={z.id} value={z.id}>{z.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Alamat</Label>
                <Input placeholder="Alamat lengkap" value={registerForm.address} onChange={e => setRegisterForm({ ...registerForm, address: e.target.value })} />
              </div>

              {registerForm.role === 'MERCHANT' && (
                <>
                  <div className="space-y-2">
                    <Label>Nama Merchant</Label>
                    <Input placeholder="Nama Restoran / Toko" value={registerForm.merchantName} onChange={e => setRegisterForm({ ...registerForm, merchantName: e.target.value })} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Deskripsi</Label>
                    <Input placeholder="Deskripsi singkat" value={registerForm.description} onChange={e => setRegisterForm({ ...registerForm, description: e.target.value })} />
                  </div>
                </>
              )}

              {registerForm.role === 'DRIVER' && (
                <>
                  <div className="space-y-2">
                    <Label>Jenis Kendaraan</Label>
                    <Select value={registerForm.vehicleType} onValueChange={v => setRegisterForm({ ...registerForm, vehicleType: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="motorcycle">Motor</SelectItem>
                        <SelectItem value="car">Mobil</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Plat Kendaraan</Label>
                    <Input placeholder="KT 1234 ABC" value={registerForm.vehiclePlate} onChange={e => setRegisterForm({ ...registerForm, vehiclePlate: e.target.value })} />
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label>Password</Label>
                <Input type="password" placeholder="Minimal 6 karakter" value={registerForm.password} onChange={e => setRegisterForm({ ...registerForm, password: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>Konfirmasi Password</Label>
                <Input type="password" placeholder="Ulangi password" value={registerForm.confirmPassword} onChange={e => setRegisterForm({ ...registerForm, confirmPassword: e.target.value })} required />
              </div>

              <Button type="submit" className="w-full bg-orange-500 hover:bg-orange-600" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Daftar Sekarang
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
