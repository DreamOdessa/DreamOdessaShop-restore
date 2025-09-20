import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguage } from "@/components/language-provider";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface OrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId?: string;
  availablePackages?: string[];
  cartItems?: any[];
  onSubmit?: () => void;
  language?: string;
}

export function OrderModal({ open, onOpenChange, productId, availablePackages = ['50г', '100г', '500г', '1кг'], cartItems, onSubmit, language }: OrderModalProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    customerName: "",
    customerPhone: "",
    customerComment: "",
    packageSize: "",
  });

  const orderMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/orders", data);
    },
    onSuccess: () => {
      toast({
        title: "Success!",
        description: "Order request sent! We will contact you via Telegram.",
      });
      setFormData({ customerName: "", customerPhone: "", customerComment: "", packageSize: "" });
      onOpenChange(false);
    },
    onError: (error) => {
      toast({
        title: t('error'),
        description: "Failed to send order request. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    orderMutation.mutate({
      ...formData,
      productId: productId || null,
    });
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold text-primary">
            {t('place_order')}
          </DialogTitle>
          <p className="text-center text-gray-600 mt-2">
            {t('order_subtitle')}
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="customerName" className="block text-sm font-medium text-gray-700 mb-2">
              {t('full_name')}
            </Label>
            <Input
              id="customerName"
              type="text"
              required
              value={formData.customerName}
              onChange={(e) => handleInputChange('customerName', e.target.value)}
              placeholder="Your full name"
              disabled={orderMutation.isPending}
            />
          </div>

          <div>
            <Label htmlFor="customerPhone" className="block text-sm font-medium text-gray-700 mb-2">
              {t('phone_number')}
            </Label>
            <Input
              id="customerPhone"
              type="tel"
              required
              value={formData.customerPhone}
              onChange={(e) => handleInputChange('customerPhone', e.target.value)}
              placeholder="+380 XX XXX XXXX"
              disabled={orderMutation.isPending}
            />
          </div>

          <div>
            <Label htmlFor="packageSize" className="block text-sm font-medium text-gray-700 mb-2">
              {t('package_size')}
            </Label>
            <Select 
              value={formData.packageSize} 
              onValueChange={(value) => handleInputChange('packageSize', value)}
              disabled={orderMutation.isPending}
            >
              <SelectTrigger>
                <SelectValue placeholder={t('package_size')} />
              </SelectTrigger>
              <SelectContent>
                {availablePackages.map((pkg) => (
                  <SelectItem key={pkg} value={pkg}>
                    {pkg}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="customerComment" className="block text-sm font-medium text-gray-700 mb-2">
              {t('comment')}
            </Label>
            <Textarea
              id="customerComment"
              rows={3}
              value={formData.customerComment}
              onChange={(e) => handleInputChange('customerComment', e.target.value)}
              placeholder="Additional details about your order..."
              disabled={orderMutation.isPending}
            />
          </div>

          <Button 
            type="submit" 
            className="w-full bg-secondary hover:bg-yellow-500"
            disabled={orderMutation.isPending}
          >
            {orderMutation.isPending ? t('loading') : t('send_order_request')}
          </Button>
        </form>

        <p className="text-sm text-gray-500 text-center mt-4">
          {t('order_confirmation')}
        </p>
      </DialogContent>
    </Dialog>
  );
}
