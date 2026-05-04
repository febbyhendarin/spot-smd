'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { useAppStore } from '@/store/app-store';
import { useCartStore } from '@/store/cart-store';
import { ArrowLeft, Plus, Minus, Trash2, MessageSquare, Home, ShoppingBag } from 'lucide-react';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

export function CustomerCart() {
  const { navigate } = useAppStore();
  const { items, merchantId, updateQuantity, updateNotes, removeItem, getSubtotal, clearCart } = useCartStore();

  const subtotal = getSubtotal();
  const isEmpty = items.length === 0;

  return (
    <div className="max-w-4xl mx-auto px-4 py-4 pb-32">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate('customer-home')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-xl font-bold">Keranjang</h1>
          {!isEmpty && (
            <Button
              variant="link"
              className="text-red-500 text-xs p-0 h-auto hover:text-red-600"
              onClick={clearCart}
            >
              Hapus Semua
            </Button>
          )}
        </div>
      </div>

      {isEmpty ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-32 h-32 rounded-full bg-orange-50 flex items-center justify-center mb-6">
            <ShoppingBag className="h-16 w-16 text-orange-300" />
          </div>
          <h2 className="text-xl font-bold text-gray-700">Keranjang kosong</h2>
          <p className="text-gray-500 mt-2 text-sm text-center max-w-xs">
            Yuk, mulai pesan makanan favorit Anda dari restoran terdekat!
          </p>
          <Button
            className="mt-6 bg-orange-600 hover:bg-orange-700 gap-2"
            onClick={() => navigate('customer-home')}
          >
            <Home className="h-4 w-4" />
            Jelajahi Restoran
          </Button>
        </div>
      ) : (
        <>
          {/* Cart Items */}
          <div className="space-y-3">
            {items.map((cartItem) => {
              const itemSubtotal = cartItem.menuItem.price * cartItem.quantity;
              return (
                <Card key={cartItem.menuItem.id} className="overflow-hidden">
                  <CardContent className="p-4">
                    <div className="flex gap-3">
                      {/* Image placeholder */}
                      <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-orange-50 to-orange-100 flex items-center justify-center text-2xl flex-shrink-0">
                        {cartItem.menuItem.image ? (
                          <img
                            src={cartItem.menuItem.image}
                            alt={cartItem.menuItem.name}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : (
                          '🍔'
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <h3 className="font-semibold text-sm text-gray-900 truncate pr-2">
                            {cartItem.menuItem.name}
                          </h3>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 flex-shrink-0 text-gray-400 hover:text-red-500"
                            onClick={() => removeItem(cartItem.menuItem.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <p className="text-sm font-bold text-orange-600 mt-0.5">
                          {formatCurrency(itemSubtotal)}
                        </p>
                        <p className="text-xs text-gray-400">
                          {formatCurrency(cartItem.menuItem.price)} / porsi
                        </p>

                        {/* Notes */}
                        <Input
                          placeholder="Tambahkan catatan..."
                          className="mt-2 h-8 text-xs"
                          value={cartItem.notes || ''}
                          onChange={(e) => updateNotes(cartItem.menuItem.id, e.target.value)}
                        />

                        {/* Quantity controls */}
                        <div className="flex items-center gap-3 mt-2">
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-8 w-8 rounded-full"
                            onClick={() => updateQuantity(cartItem.menuItem.id, cartItem.quantity - 1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="text-sm font-bold w-6 text-center">{cartItem.quantity}</span>
                          <Button
                            size="icon"
                            variant="outline"
                            className="h-8 w-8 rounded-full border-orange-300 text-orange-600 hover:bg-orange-50"
                            onClick={() => updateQuantity(cartItem.menuItem.id, cartItem.quantity + 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Order Summary */}
          <Card className="mt-6">
            <CardContent className="p-4">
              <h3 className="font-semibold mb-3">Ringkasan Pesanan</h3>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Subtotal ({items.length} menu)</span>
                <span className="font-semibold">{formatCurrency(subtotal)}</span>
              </div>
              <Separator className="my-3" />
              <div className="flex justify-between">
                <span className="font-semibold text-gray-900">Total</span>
                <span className="font-bold text-orange-600 text-lg">{formatCurrency(subtotal)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Checkout Button */}
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t shadow-[0_-4px_12px_rgba(0,0,0,0.1)] z-40">
            <div className="max-w-4xl mx-auto">
              <Button
                className="w-full h-14 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold text-base"
                onClick={() => navigate('customer-checkout')}
              >
                Lanjut ke Checkout — {formatCurrency(subtotal)}
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
