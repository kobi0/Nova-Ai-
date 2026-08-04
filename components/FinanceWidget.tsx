import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Widget } from './Widget';
import { WalletIcon, PencilIcon, PlusIcon, TrashIcon, CheckmarkIcon } from './icons/Icons';
import { Currency, Bill, AvailableCurrency } from '../types';

interface FinanceWidgetProps {
  data: {
    balance: number;
    upcomingBills: Bill[];
    spendingCategory: string;
    spendingAmount: number;
  };
  className?: string;
  currency: Currency;
  availableCurrencies: AvailableCurrency[];
  onCurrencyChange: (currency: Currency) => void;
  onAddBill: (name: string, amount: number, due: string) => void;
  onUpdateBill: (id: number, newBillData: Partial<Bill>) => void;
  onDeleteBill: (id: number) => void;
  onOpenAddCurrencyModal: () => void;
  updateCount?: number;
  onExpand?: () => void;
}

const BillItem: React.FC<{ bill: Bill, symbol: string, onUpdate: (id: number, data: Partial<Bill>) => void, onDelete: (id: number) => void }> = ({ bill, symbol, onUpdate, onDelete }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [name, setName] = useState(bill.name);
    const [amount, setAmount] = useState(bill.amount.toString());
    const [due, setDue] = useState(bill.due);

    const handleSave = () => {
        onUpdate(bill.id, { name, amount: parseFloat(amount) || 0, due });
        setIsEditing(false);
    };
    
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleSave();
        if (e.key === 'Escape') setIsEditing(false);
    };

    return (
        <motion.div 
            whileHover={{ scale: 1.01, translateY: -2 }}
            className="group relative overflow-hidden flex justify-between items-center bg-slate-900/40 backdrop-blur-3xl p-4 rounded-2xl border border-white/10 shadow-lg transition-all duration-500 hover:border-blue-500/30 hover:shadow-[0_15px_30px_-10px_rgba(0,0,0,0.5)]"
        >
            {/* Glossy Overlay */}
            <div className="absolute inset-0 bg-gradient-to-tr from-white/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
            
            {isEditing ? (
                <div className="flex flex-col sm:flex-row items-center gap-3 flex-grow relative z-10">
                    <input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={handleKeyDown} onBlur={handleSave} className="w-full sm:flex-grow bg-slate-950/80 border border-white/10 text-white rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-0" autoFocus />
                    <div className="flex gap-2 w-full sm:w-auto">
                        <input value={amount} onChange={(e) => setAmount(e.target.value)} onKeyDown={handleKeyDown} onBlur={handleSave} className="w-full sm:w-24 bg-slate-950/80 border border-white/10 text-white rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                        <input value={due} onChange={(e) => setDue(e.target.value)} onKeyDown={handleKeyDown} onBlur={handleSave} className="w-full sm:w-28 bg-slate-950/80 border border-white/10 text-white rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                </div>
            ) : (
                <>
                    <div className="relative z-10">
                        <p className="font-black text-slate-100 tracking-tight group-hover:text-white transition-colors">{bill.name}</p>
                        <div className="flex items-center gap-2 mt-1">
                            <div className="w-1.5 h-1.5 rounded-full bg-slate-500 group-hover:bg-blue-400 transition-colors" />
                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest group-hover:text-slate-400 transition-colors">{bill.due}</p>
                        </div>
                    </div>
                    <div className="flex items-center relative z-10">
                        <div className="text-right mr-5">
                            <p className="text-lg font-black text-red-400 drop-shadow-[0_0_10px_rgba(248,113,113,0.3)] group-hover:scale-110 transition-transform duration-500">{symbol}{bill.amount.toFixed(2)}</p>
                        </div>
                        <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-x-4 group-hover:translate-x-0">
                            <button onClick={() => setIsEditing(true)} className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/5 transition-all"><PencilIcon className="h-4 w-4"/></button>
                            <button onClick={() => onDelete(bill.id)} className="text-slate-400 hover:text-red-500 p-2 rounded-xl hover:bg-red-500/10 transition-all"><TrashIcon className="h-4 w-4"/></button>
                        </div>
                    </div>
                </>
            )}
        </motion.div>
    );
};

const AddBillForm: React.FC<{ onAdd: (name: string, amount: number, due: string) => void }> = ({ onAdd }) => {
    const [name, setName] = useState('');
    const [amount, setAmount] = useState('');
    const [due, setDue] = useState('');

    const handleAdd = () => {
        const parsedAmount = parseFloat(amount);
        if (name && !isNaN(parsedAmount) && due) {
            onAdd(name, parsedAmount, due);
            setName('');
            setAmount('');
            setDue('');
        }
    };

    return (
        <div className="flex flex-col sm:flex-row items-center gap-2">
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Bill name" className="w-full sm:flex-grow bg-slate-900/70 border border-black/20 shadow-inner text-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-0"/>
            <input value={amount} onChange={e => setAmount(e.target.value)} placeholder="Amount" className="w-full sm:w-24 bg-slate-900/70 border border-black/20 shadow-inner text-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"/>
            <input value={due} onChange={e => setDue(e.target.value)} placeholder="Due date" className="w-full sm:w-28 bg-slate-900/70 border border-black/20 shadow-inner text-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"/>
            <button onClick={handleAdd} className="w-full sm:w-auto bg-gradient-to-b from-blue-500 to-blue-600 text-white font-bold p-2.5 rounded-lg transition-all duration-200 border-b-4 border-blue-700 hover:from-blue-400 hover:to-blue-500 active:border-b-0 active:translate-y-1 flex items-center justify-center"><PlusIcon className="h-5 w-5"/></button>
        </div>
    );
};


export const FinanceWidget: React.FC<FinanceWidgetProps> = ({ data, className, currency, availableCurrencies, onCurrencyChange, onAddBill, onUpdateBill, onDeleteBill, onOpenAddCurrencyModal, updateCount, onExpand }) => {
  const currentCurrency = availableCurrencies.find(c => c.code === currency) || { code: 'USD', symbol: '$' };
  const symbol = currentCurrency.symbol;
  
  const handleCurrencyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (value === 'add_new') {
        onOpenAddCurrencyModal();
    } else {
        onCurrencyChange(value);
    }
  };

  return (
    <Widget 
        title="Financial Snapshot" 
        icon={<WalletIcon />} 
        className={className} 
        updateCount={updateCount} 
        onExpand={onExpand}
        headerAction={
            <select 
                value={currency} 
                onChange={handleCurrencyChange}
                className="select-hyper-realistic text-[10px] p-1 border-none bg-white/5 hover:bg-white/10"
            >
                {availableCurrencies.map(c => (
                    <option key={c.code} value={c.code}>{c.symbol} {c.code}</option>
                ))}
                <option value="add_new" className="text-blue-400 font-semibold bg-slate-800">... Add New</option>
            </select>
        }
    >
      <div className="flex flex-col h-full">
        <div className="space-y-4">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-slate-400">Current Balance</p>
              <p className="text-3xl font-bold text-green-400">{symbol}{data.balance.toLocaleString()}</p>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-400 mb-2">Upcoming Bills</p>
            <div className="space-y-2">
              {data.upcomingBills.map(bill => (
                <BillItem key={bill.id} bill={bill} symbol={symbol} onUpdate={onUpdateBill} onDelete={onDeleteBill} />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-700">
             <AddBillForm onAdd={onAddBill} />
        </div>
        
      </div>
    </Widget>
  );
};