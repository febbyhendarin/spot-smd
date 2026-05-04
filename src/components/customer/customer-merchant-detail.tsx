'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useAppStore } from '@/store/app-store';
import { useCartStore } from '@/store/cart-store';
import { api } from '@/lib/api';
import type { MerchantProfile, MenuItem, MenuCategory } from '@/lib/types';
import { ArrowLeft, Star, Clock, MapPin, Phone, ShoppingCart, Plus, Minus, Info, UtensilsCrossed } from 'lucide-react';
import { toast } from 'sonner';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

const FOOD_EMOJIS = ['🍔', '🍕', '🍜', '🍛', '🍗', '🍣', '🥗', '🌮', '🍱', '🥘', '🍝', '🥐'];

function getRandomEmoji(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return FOOD_EMOJIS[Math.abs(hash) % FOOD_EMOJIS.length];
}

export function CustomerMerchantDetail() {
  const { selectedMerchantId, navigate } = useAppStore();
  const { items: cartItems, addItem, updateQuantity, getItemCount, getSubtotal } = useCartStore();
  const [merchant, setMerchant] = useState<MerchantProfile | null>(null);
  const [menuCategories, setMenuCategories] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!selectedMerchantId) {
      navigate('customer-home');
      return;
    }
    async function fetchData() {
      setLoading(true);
      try {
        const data = await api.get<{ merchant: MerchantProfile; categories: MenuCategory[] }>(`/merchants/${selectedMerchantId}`);
        setMerchant(data.merchant);
        setMenuCategories(data.categories || []);
      } catch {
        toast.error('Gagal memuat data merchant');
        navigate('customer-home');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [selectedMerchantId, navigate]);

  const getCartItem = (menuItemId: string) => cartItems.find(i => i.menuItem.id === menuItemId);

  const handleAddToCart = (menuItem: MenuItem) => {
    if (!merchant) return;
    addItem({ menuItem, merchant, quantity: 1 });
    toast.success(`${menuItem.name} ditambahkan ke keranjang`);
  };

  const cartItemCount = getItemCount();
  const cartSubtotal = getSubtotal();
  const hasCartItems = cartItemCount > 0;

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="flex items-center gap-3 px-3 sm:px-4 pt-4">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-8 w-48" />
        </div>
        <Skeleton className="h-48 w-full rounded-none" />
        <div className="px-4 space-y-3">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (!merchant) return null;

  const stars = [];
  for (let i = 1; i <= 5; i++) {
    stars.push(
      <Star
        key={i}
        className={`h-4 w-4 ${i <= Math.round(merchant.rating || 0) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
      />
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Banner */}
      <div className="relative">
        {merchant.banner ? (
          <div className="h-40 sm:h-52 relative">
            <img src={merchant.banner} alt={merchant.name} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
          </div>
        ) : (
          <div className="bg-gradient-to-r from-orange-600 to-orange-400 h-40 sm:h-52">
            <div className="absolute inset-0 bg-black/10" />
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-4 left-4 bg-white/80 hover:bg-white rounded-full"
          onClick={() => navigate('customer-home')}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="absolute -bottom-6 left-3 sm:left-4 right-3 sm:right-4">
          <Card className="shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-orange-100 to-orange-50 flex items-center justify-center text-3xl shadow-sm overflow-hidden">
                    {merchant.logo ? (
                      <img src={merchant.logo} alt={merchant.name} className="w-full h-full object-cover" />
                    ) : (
                      <span>🍽️</span>
                    )}
                  </div>
                  <div>
                    <h1 className="text-xl font-bold text-gray-900">{merchant.name}</h1>
                    <p className="text-sm text-gray-500 mt-0.5 line-clamp-1">{merchant.description || ''}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex items-center gap-0.5">{stars}</div>
                      <span className="text-sm text-gray-500">({merchant.rating?.toFixed(1) || '0.0'})</span>
                    </div>
                  </div>
                </div>
                <Badge className={merchant.isOpen ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                  {merchant.isOpen ? 'Buka' : 'Tutup'}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Content */}
      <div className="px-3 sm:px-4 pt-16 pb-24">
        <Tabs defaultValue="menu">
          <TabsList className="w-full grid grid-cols-2">
            <TabsTrigger value="menu" className="gap-1.5">
              <UtensilsCrossed className="h-4 w-4" />
              Menu
            </TabsTrigger>
            <TabsTrigger value="info" className="gap-1.5">
              <Info className="h-4 w-4" />
              Info
            </TabsTrigger>
          </TabsList>

          <TabsContent value="menu" className="mt-4">
            {menuCategories.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-4xl mb-2">📋</p>
                <p className="text-gray-500">Belum ada menu tersedia</p>
              </div>
            ) : (
              <Accordion type="multiple" defaultValue={menuCategories.map(c => c.id)} className="space-y-2">
                {menuCategories.map((category) => (
                  <AccordionItem key={category.id} value={category.id} className="border rounded-xl px-4">
                    <AccordionTrigger className="hover:no-underline py-3">
                      <span className="font-semibold text-gray-800">{category.name}</span>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-3 pb-2">
                        {category.items?.filter(i => i.isAvailable).map((item) => {
                          const cartItem = getCartItem(item.id);
                          return (
                            <Card key={item.id} className="border-gray-100">
                              <CardContent className="p-3">
                                <div className="flex gap-3">
                                  <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-orange-50 to-orange-100 flex items-center justify-center text-2xl flex-shrink-0">
                                    {item.image ? (
                                      <img src={item.image} alt={item.name} className="w-full h-full object-cover rounded-lg" />
                                    ) : (
                                      getRandomEmoji(item.name)
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <h4 className="font-medium text-gray-900 text-sm">{item.name}</h4>
                                    {item.description && (
                                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{item.description}</p>
                                    )}
                                    <p className="text-sm font-bold text-orange-600 mt-1">{formatCurrency(item.price)}</p>
                                  </div>
                                  <div className="flex items-end flex-shrink-0">
                                    {!cartItem ? (
                                      <Button
                                        size="icon"
                                        variant="outline"
                                        className="h-9 w-9 sm:h-8 sm:w-8 rounded-full border-orange-300 text-orange-600 hover:bg-orange-50"
                                        onClick={() => handleAddToCart(item)}
                                        disabled={!merchant.isOpen}
                                      >
                                        <Plus className="h-4 w-4" />
                                      </Button>
                                    ) : (
                                      <div className="flex items-center gap-2">
                                        <Button
                                          size="icon"
                                          variant="outline"
                                          className="h-9 w-9 sm:h-8 sm:w-8 rounded-full"
                                          onClick={() => updateQuantity(item.id, cartItem.quantity - 1)}
                                        >
                                          <Minus className="h-3 w-3" />
                                        </Button>
                                        <span className="text-sm font-bold w-6 text-center">{cartItem.quantity}</span>
                                        <Button
                                          size="icon"
                                          variant="outline"
                                          className="h-9 w-9 sm:h-8 sm:w-8 rounded-full border-orange-300 text-orange-600 hover:bg-orange-50"
                                          onClick={() => handleAddToCart(item)}
                                        >
                                          <Plus className="h-3 w-3" />
                                        </Button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            )}
          </TabsContent>

          <TabsContent value="info" className="mt-4 space-y-4">
            <Card>
              <CardContent className="p-4 space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-orange-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-sm">Alamat</h3>
                    <p className="text-sm text-gray-600 mt-0.5">{merchant.address || 'Belum tersedia'}</p>
                  </div>
                </div>
                <Separator />
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-orange-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-sm">Jam Operasional</h3>
                    <p className="text-sm text-gray-600 mt-0.5">
                      {merchant.isOpen ? 'Buka sekarang' : 'Sedang tutup'}
                    </p>
                  </div>
                </div>
                <Separator />
                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 text-orange-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-sm">Telepon</h3>
                    <p className="text-sm text-gray-600 mt-0.5">{merchant.zoneCity?.name || 'Belum tersedia'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Floating Cart Button */}
      {hasCartItems && (
        <div className="fixed bottom-0 left-0 right-0 p-3 sm:p-4 bg-white border-t shadow-[0_-4px_12px_rgba(0,0,0,0.1)] z-40 pb-safe">
          <div className="max-w-4xl mx-auto">
            <Button
              className="w-full h-14 bg-orange-600 hover:bg-orange-700 text-white rounded-xl gap-3"
              onClick={() => navigate('customer-cart')}
            >
              <ShoppingCart className="h-5 w-5" />
              <span className="font-semibold">{cartItemCount} item</span>
              <Separator orientation="vertical" className="h-6 bg-orange-400" />
              <span className="font-bold">{formatCurrency(cartSubtotal)}</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
