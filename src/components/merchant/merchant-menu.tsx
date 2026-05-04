'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { api } from '@/lib/api';
import type { MenuItem, MenuCategory, MerchantProfile } from '@/lib/types';
import { toast } from 'sonner';
import {
  Plus,
  MoreVertical,
  Pencil,
  Trash2,
  Utensils,
  ImageOff,
  Search,
  ImageIcon,
  X,
  Loader2,
} from 'lucide-react';

const formatRp = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

interface MeResponse {
  user: { id: string; name: string; role: string };
  profile: MerchantProfile;
  wallet: { balance: number };
}

interface MenuData {
  categories: (MenuCategory & { items: MenuItem[] })[];
  ungroupedItems: MenuItem[];
}

export function MerchantMenu() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [menuData, setMenuData] = useState<MenuData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('categories');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');

  // Category dialog
  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [catEditId, setCatEditId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catSaving, setCatSaving] = useState(false);

  // Menu item dialog
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [itemEditId, setItemEditId] = useState<string | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemCategory, setItemCategory] = useState('');
  const [itemImage, setItemImage] = useState('');
  const [itemAvailable, setItemAvailable] = useState(true);
  const [itemSaving, setItemSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);

  // Delete confirmation
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'category' | 'item'; id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMe = useCallback(async () => {
    try {
      const data = await api.get<MeResponse>('/auth/me');
      setMe(data);
      return data.profile.id;
    } catch {
      toast.error('Gagal memuat profil');
      return null;
    }
  }, []);

  const fetchMenu = useCallback(async (merchantId: string) => {
    try {
      const data = await api.get<MenuData>(`/menu/${merchantId}`);
      setMenuData(data);
    } catch {
      toast.error('Gagal memuat menu');
    }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const merchantId = await fetchMe();
    if (merchantId) {
      await fetchMenu(merchantId);
    }
    setLoading(false);
  }, [fetchMe, fetchMenu]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const merchantId = me?.profile?.id;

  // Category CRUD
  const openAddCategory = () => {
    setCatEditId(null);
    setCatName('');
    setCatDialogOpen(true);
  };

  const openEditCategory = (cat: MenuCategory) => {
    setCatEditId(cat.id);
    setCatName(cat.name);
    setCatDialogOpen(true);
  };

  const saveCategory = async () => {
    if (!catName.trim() || !merchantId) return;
    setCatSaving(true);
    try {
      if (catEditId) {
        await api.put(`/menu/category/${merchantId}`, { id: catEditId, name: catName.trim() });
        toast.success('Kategori berhasil diperbarui');
      } else {
        await api.post(`/menu/category/${merchantId}`, { name: catName.trim() });
        toast.success('Kategori berhasil ditambahkan');
      }
      setCatDialogOpen(false);
      await fetchMenu(merchantId);
    } catch (err) {
      toast.error('Gagal menyimpan kategori');
    } finally {
      setCatSaving(false);
    }
  };

  const confirmDelete = (target: { type: 'category' | 'item'; id: string; name: string }) => {
    setDeleteTarget(target);
    setDeleteDialogOpen(true);
  };

  const executeDelete = async () => {
    if (!deleteTarget || !merchantId) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'category') {
        await api.delete(`/menu/category/${merchantId}?id=${deleteTarget.id}`);
        toast.success('Kategori berhasil dihapus');
      } else {
        await api.delete(`/menu/${merchantId}?id=${deleteTarget.id}`);
        toast.success('Menu berhasil dihapus');
      }
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
      await fetchMenu(merchantId);
    } catch {
      toast.error('Gagal menghapus');
    } finally {
      setDeleting(false);
    }
  };

  // Menu Item CRUD
  const openAddItem = () => {
    setItemEditId(null);
    setItemName('');
    setItemDesc('');
    setItemPrice('');
    setItemCategory('');
    setItemImage('');
    setItemAvailable(true);
    setItemDialogOpen(true);
  };

  const openEditItem = (item: MenuItem) => {
    setItemEditId(item.id);
    setItemName(item.name);
    setItemDesc(item.description || '');
    setItemPrice(String(item.price));
    setItemCategory(item.categoryId || '');
    setItemImage(item.image || '');
    setItemAvailable(item.isAvailable);
    setItemDialogOpen(true);
  };

  const saveItem = async () => {
    if (!itemName.trim() || !itemPrice || !merchantId) return;
    setItemSaving(true);
    try {
      const body = {
        ...(itemEditId && { id: itemEditId }),
        name: itemName.trim(),
        description: itemDesc.trim() || null,
        price: parseFloat(itemPrice),
        categoryId: (itemCategory && itemCategory !== 'none') ? itemCategory : null,
        image: itemImage.trim() || null,
        isAvailable: itemAvailable,
      };
      if (itemEditId) {
        await api.put(`/menu/${merchantId}`, body);
        toast.success('Menu berhasil diperbarui');
      } else {
        await api.post(`/menu/${merchantId}`, body);
        toast.success('Menu berhasil ditambahkan');
      }
      setItemDialogOpen(false);
      await fetchMenu(merchantId);
    } catch {
      toast.error('Gagal menyimpan menu');
    } finally {
      setItemSaving(false);
    }
  };

  const toggleAvailability = async (item: MenuItem) => {
    if (!merchantId) return;
    try {
      await api.put(`/menu/${merchantId}`, {
        id: item.id,
        isAvailable: !item.isAvailable,
      });
      toast.success(item.isAvailable ? 'Menu dinonaktifkan' : 'Menu diaktifkan');
      await fetchMenu(merchantId);
    } catch {
      toast.error('Gagal mengubah ketersediaan');
    }
  };

  // Image upload with compression
  const compressImage = (file: File, maxSize: number, maxFileSizeKB: number): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const ratio = Math.min(maxSize / width, maxSize / height, 1);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) { reject(new Error('Canvas context failed')); return; }
          ctx.drawImage(img, 0, 0, width, height);
          let quality = 0.9;
          const tryCompress = (): string => {
            const dataUrl = canvas.toDataURL('image/jpeg', quality);
            const sizeKB = Math.round((dataUrl.length - `data:image/jpeg;base64,`.length) * 3 / 4 / 1024);
            if (sizeKB > maxFileSizeKB && quality > 0.1) {
              quality -= 0.1;
              return tryCompress();
            }
            return dataUrl;
          };
          resolve(tryCompress());
        };
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('File harus berupa gambar');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran file maksimal 5MB');
      return;
    }
    setImageUploading(true);
    try {
      const compressed = await compressImage(file, 300, 500);
      setItemImage(compressed);
      toast.success('Gambar berhasil diunggah');
    } catch {
      toast.error('Gagal mengunggah gambar');
    } finally {
      setImageUploading(false);
      e.target.value = '';
    }
  };

  // Computed
  const allItems = menuData
    ? [
        ...menuData.categories.flatMap((c) => c.items.map((i) => ({ ...i, _catName: c.name }))),
        ...menuData.ungroupedItems.map((i) => ({ ...i, _catName: undefined as string | undefined })),
      ]
    : [];

  const filteredItems = allItems.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'all' || item.categoryId === filterCategory;
    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Kelola Menu</h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl sm:text-2xl font-bold">Kelola Menu</h1>
        <Button onClick={activeTab === 'categories' ? openAddCategory : openAddItem} size="default" className="sm:size-sm h-10 min-w-[44px]">
          <Plus className="h-4 w-4 sm:mr-1" />
          <span className="hidden sm:inline">{activeTab === 'categories' ? 'Tambah Kategori' : 'Tambah Menu'}</span>
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full max-w-md grid-cols-2 h-11">
          <TabsTrigger value="categories" className="text-xs sm:text-sm">Kategori ({menuData?.categories.length || 0})</TabsTrigger>
          <TabsTrigger value="items" className="text-xs sm:text-sm">Menu Items ({allItems.length})</TabsTrigger>
        </TabsList>

        {/* Categories Tab */}
        <TabsContent value="categories" className="mt-4">
          {(!menuData?.categories || menuData.categories.length === 0) ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Utensils className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
                <p className="text-muted-foreground">Belum ada kategori</p>
                <Button onClick={openAddCategory} variant="outline" className="mt-3" size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  Tambah Kategori Pertama
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {menuData.categories.map((cat) => (
                <Card key={cat.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-3 sm:p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold">{cat.name}</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {cat.items?.length || 0} item
                        </p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-9 w-9 min-h-[36px] min-w-[36px]">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditCategory(cat)}>
                            <Pencil className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => confirmDelete({ type: 'category', id: cat.id, name: cat.name })}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Hapus
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    {cat.items && cat.items.length > 0 && (
                      <div className="mt-3 space-y-1">
                        {cat.items.slice(0, 3).map((item) => (
                          <div key={item.id} className="text-xs text-muted-foreground flex justify-between">
                            <span className="truncate">{item.name}</span>
                            <span className="shrink-0 ml-2">{formatRp(item.price)}</span>
                          </div>
                        ))}
                        {cat.items.length > 3 && (
                          <p className="text-xs text-orange-600 font-medium">
                            +{cat.items.length - 3} lainnya
                          </p>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Menu Items Tab */}
        <TabsContent value="items" className="mt-4 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Cari menu..."
                className="pl-9 h-11"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Semua Kategori" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Kategori</SelectItem>
                {menuData?.categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {filteredItems.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Utensils className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
                <p className="text-muted-foreground">
                  {searchQuery || filterCategory !== 'all' ? 'Tidak ada menu yang cocok' : 'Belum ada menu item'}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredItems.map((item) => (
                <Card key={item.id} className="overflow-hidden hover:shadow-md transition-shadow">
                  <div className="aspect-video bg-gray-100 relative">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                          (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                        }}
                      />
                    ) : null}
                    <div className={`absolute inset-0 flex items-center justify-center bg-gray-100 ${item.image ? 'hidden' : ''}`}>
                      <ImageOff className="h-8 w-8 text-gray-300" />
                    </div>
                    {!item.isAvailable && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <Badge variant="destructive">Habis</Badge>
                      </div>
                    )}
                  </div>
                  <CardContent className="p-3 sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-sm truncate">{item.name}</h3>
                        <p className="text-orange-600 font-bold text-sm mt-0.5">{formatRp(item.price)}</p>
                        {item._catName && (
                          <Badge variant="outline" className="text-[10px] mt-1">
                            {item._catName}
                          </Badge>
                        )}
                        <p className="text-[10px] text-muted-foreground mt-1">
                          Terjual: {item.totalSold}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <Switch
                          checked={item.isAvailable}
                          onCheckedChange={() => toggleAvailability(item)}
                          className="scale-75"
                        />
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-9 w-9 min-h-[36px] min-w-[36px]">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEditItem(item)}>
                              <Pencil className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-red-600"
                              onClick={() => confirmDelete({ type: 'item', id: item.id, name: item.name })}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Hapus
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Category Dialog */}
      <Dialog open={catDialogOpen} onOpenChange={setCatDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{catEditId ? 'Edit Kategori' : 'Tambah Kategori'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label htmlFor="cat-name">Nama Kategori</Label>
              <Input
                id="cat-name"
                placeholder="Contoh: Makanan Utama"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCatDialogOpen(false)}>
              Batal
            </Button>
            <Button onClick={saveCategory} disabled={catSaving || !catName.trim()}>
              {catSaving ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Menu Item Dialog */}
      <Dialog open={itemDialogOpen} onOpenChange={setItemDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{itemEditId ? 'Edit Menu' : 'Tambah Menu'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label htmlFor="item-name">Nama Menu *</Label>
              <Input
                id="item-name"
                placeholder="Contoh: Nasi Goreng Spesial"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="item-desc">Deskripsi</Label>
              <Textarea
                id="item-desc"
                placeholder="Deskripsi singkat menu"
                value={itemDesc}
                onChange={(e) => setItemDesc(e.target.value)}
                className="mt-1.5"
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="item-price">Harga (Rp) *</Label>
              <Input
                id="item-price"
                type="number"
                placeholder="25000"
                value={itemPrice}
                onChange={(e) => setItemPrice(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label>Kategori</Label>
              <Select value={itemCategory} onValueChange={setItemCategory}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Pilih kategori (opsional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Tanpa Kategori</SelectItem>
                  {menuData?.categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Gambar Menu</Label>
              <p className="text-[10px] text-muted-foreground mt-0.5 mb-2">Maks 300x300px, max 500KB (otomatis dikompres)</p>
              {itemImage ? (
                <div className="relative mt-1.5">
                  <div className="w-24 h-24 rounded-lg overflow-hidden border border-gray-200">
                    <img
                      src={itemImage}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                    onClick={() => setItemImage('')}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ) : (
                <label className="mt-1.5 flex flex-col items-center justify-center w-24 h-24 rounded-lg border-2 border-dashed border-gray-300 hover:border-orange-400 hover:bg-orange-50 cursor-pointer transition-colors">
                  {imageUploading ? (
                    <Loader2 className="h-6 w-6 text-orange-500 animate-spin" />
                  ) : (
                    <>
                      <ImageIcon className="h-6 w-6 text-gray-400" />
                      <span className="text-[10px] text-gray-400 mt-1">Upload</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageUpload}
                    disabled={imageUploading}
                  />
                </label>
              )}
              {!itemImage && (
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                  disabled={imageUploading}
                  id="item-image-upload"
                />
              )}
            </div>
            <div className="flex items-center gap-3">
              <Switch
                id="item-available"
                checked={itemAvailable}
                onCheckedChange={setItemAvailable}
              />
              <Label htmlFor="item-available">Tersedia</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setItemDialogOpen(false)}>
              Batal
            </Button>
            <Button onClick={saveItem} disabled={itemSaving || !itemName.trim() || !itemPrice}>
              {itemSaving ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Konfirmasi Hapus</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Apakah Anda yakin ingin menghapus <strong>{deleteTarget?.name}</strong>?
            {deleteTarget?.type === 'category' && ' Semua item dalam kategori ini akan menjadi tanpa kategori.'}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Batal
            </Button>
            <Button variant="destructive" onClick={executeDelete} disabled={deleting}>
              {deleting ? 'Menghapus...' : 'Hapus'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
