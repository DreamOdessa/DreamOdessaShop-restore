import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface OrderFormProps {
  products: Array<{ id: string; name: string; quantity: number }>;
  user: {
    name: string;
    phone: string;
    email?: string;
    city?: string;
  };
}

export function OrderForm({ products, user }: OrderFormProps) {
  const [deliveryType, setDeliveryType] = useState<string>("");
  const [deliveryOption, setDeliveryOption] = useState<string>("");
  const [address, setAddress] = useState<string>("");
  const [placeName, setPlaceName] = useState<string>("");
  const [branchNumber, setBranchNumber] = useState<string>("");
  const [paymentType, setPaymentType] = useState<string>("");
  const [urgentDelivery, setUrgentDelivery] = useState(false);
  const [contactClient, setContactClient] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Формируем сообщение для Telegram-бота
    const orderMessage = `\nНовый заказ:\n\nДанные клиента:\nИмя: ${user.name}\nТелефон: ${user.phone}\nПочта: ${user.email || "-"}\nГород: ${user.city || "-"}\n\nДоставка: ${deliveryType}${deliveryType === "nova-poshta" ? ` (${deliveryOption === "place" ? "В заведение" : "В отделение/почтомат"})` : ""}\n${deliveryType === "nova-poshta" && deliveryOption === "place" ? `Адрес: ${address}\nНазвание заведения: ${placeName || "-"}` : ""}\n${deliveryType === "nova-poshta" && deliveryOption === "branch" ? `Номер отделения/почтомата: ${branchNumber}` : ""}\n${deliveryType === "odessa" ? `Адрес: ${address}\nНазвание заведения: ${placeName || "-"}` : ""}\n${deliveryType === "odessa" ? `Тип доставки: ${urgentDelivery ? "Экстренная" : "Обычная"}` : ""}\n\nОплата: ${paymentType}\nСвязаться с клиентом: ${contactClient ? "Да" : "Нет"}\n\nТовары:\n${products.map(p => `${p.name} — ${p.quantity} шт.`).join("\n")}`;
    // TODO: отправить orderMessage через Telegram-бота
    alert(orderMessage); // Временно для теста
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 p-4 bg-white rounded shadow-md max-w-xl mx-auto">
      <h2 className="text-xl font-bold mb-4">Оформление заказа</h2>
      {/* Способ доставки */}
      <div>
        <label className="font-semibold">Способ доставки</label>
        <Select value={deliveryType} onValueChange={setDeliveryType} required>
          <SelectTrigger>
            <SelectValue placeholder="Выберите способ доставки" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="nova-poshta">Отправка Новой почтой</SelectItem>
            <SelectItem value="odessa">Доставка по Одессе</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {/* Опции для Новой почты */}
      {deliveryType === "nova-poshta" && (
        <div className="space-y-2">
          <label className="font-semibold">Выберите опцию</label>
          <div className="flex gap-4">
            <Checkbox checked={deliveryOption === "place"} onCheckedChange={() => setDeliveryOption("place")}>Доставка в заведение</Checkbox>
            <Checkbox checked={deliveryOption === "branch"} onCheckedChange={() => setDeliveryOption("branch")}>Доставка в отделение/почтомат</Checkbox>
          </div>
          {deliveryOption === "place" && (
            <div className="space-y-2 mt-2">
              <Input value={address} onChange={e => setAddress(e.target.value)} placeholder="Адрес заведения" required />
              <Input value={placeName} onChange={e => setPlaceName(e.target.value)} placeholder="Название заведения (опционально)" />
            </div>
          )}
          {deliveryOption === "branch" && (
            <div className="space-y-2 mt-2">
              <Input value={branchNumber} onChange={e => setBranchNumber(e.target.value)} placeholder="Номер отделения или почтомата" required />
            </div>
          )}
        </div>
      )}
      {/* Опции для Одессы */}
      {deliveryType === "odessa" && (
        <div className="space-y-2">
          <Input value={address} onChange={e => setAddress(e.target.value)} placeholder="Адрес доставки" required />
          <Input value={placeName} onChange={e => setPlaceName(e.target.value)} placeholder="Название заведения (опционально)" />
          <label className="font-semibold mt-2">Способ доставки</label>
          <div className="flex gap-4 mt-1">
            <Checkbox checked={urgentDelivery} onCheckedChange={v => setUrgentDelivery(!!v)}>Экстренная доставка</Checkbox>
            <Checkbox checked={!urgentDelivery} onCheckedChange={v => setUrgentDelivery(!v)}>Обычная доставка</Checkbox>
          </div>
          {urgentDelivery && (
            <div className="bg-yellow-100 border-l-4 border-yellow-400 p-2 mt-2 text-sm">
              Доставка будет осуществлена в течение нескольких часов с помощью такси. Стоимость тарифа оплачивает клиент.
            </div>
          )}
          {!urgentDelivery && (
            <div className="bg-blue-100 border-l-4 border-blue-400 p-2 mt-2 text-sm">
              Доставка осуществляется два раза в неделю в рабочие дни.
            </div>
          )}
        </div>
      )}
      {/* Способ оплаты */}
      <div>
        <label className="font-semibold">Способ оплаты</label>
        <Select value={paymentType} onValueChange={setPaymentType} required>
          <SelectTrigger>
            <SelectValue placeholder="Выберите способ оплаты" />
          </SelectTrigger>
          <SelectContent>
            {deliveryType === "nova-poshta" && (
              <>
                <SelectItem value="cod">Наложенный платеж</SelectItem>
                <SelectItem value="card">На карту</SelectItem>
              </>
            )}
            {deliveryType === "odessa" && (
              <>
                <SelectItem value="card">На карту</SelectItem>
                <SelectItem value="cash">Наличные</SelectItem>
              </>
            )}
          </SelectContent>
        </Select>
      </div>
      {/* Чекбокс для связи с клиентом */}
      <div className="flex items-center gap-2 mt-2">
        <Checkbox checked={contactClient} onCheckedChange={v => setContactClient(!!v)} />
        <span>Связаться с клиентом для уточнения информации</span>
      </div>
      <Button type="submit" className="w-full mt-4">Отправить заказ</Button>
    </form>
  );
}
