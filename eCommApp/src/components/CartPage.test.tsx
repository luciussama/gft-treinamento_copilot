import { render, screen, fireEvent } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import CartPage from './CartPage';
import { CartContext, CartItem } from '../context/CartContext';
import React from 'react';

// 1. Mocks de Componentes para isolar o CartPage
vi.mock('./Header', () => ({
    default: () => <div data-testid="header">Header</div>
}));

vi.mock('./Footer', () => ({
    default: () => <div data-testid="footer">Footer</div>
}));

// Mock robusto que funciona para "import CheckoutModal" ou "import { CheckoutModal }"
vi.mock('./CheckoutModal', () => ({
    default: ({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) => (
        <div data-testid="checkout-modal">
            <button onClick={onConfirm} data-testid="confirm-checkout">Confirm</button>
            <button onClick={onCancel} data-testid="cancel-checkout">Cancel</button>
        </div>
    ),
    CheckoutModal: ({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) => (
        <div data-testid="checkout-modal">
            <button onClick={onConfirm} data-testid="confirm-checkout">Confirm</button>
            <button onClick={onCancel} data-testid="cancel-checkout">Cancel</button>
        </div>
    )
}));

// 2. Dados de Mock consistentes
const mockCartItems: CartItem[] = [
    {
        id: '1',
        name: 'Product 1',
        price: 10.00,
        quantity: 1,
        image: 'img1.jpg',
        reviews: [],
        inStock: true
    },
    {
        id: '2',
        name: 'Product 2',
        price: 20.00,
        quantity: 2,
        image: 'img2.jpg',
        reviews: [],
        inStock: true
    }
];

// 3. Helper para Renderização com Contexto
const renderWithCartContext = (items: CartItem[], clearCartMock = vi.fn()) => {
    const contextValue = {
        cartItems: items,
        clearCart: clearCartMock,
        addToCart: vi.fn()
    };
    return render(
        <CartContext.Provider value={contextValue}>
            <CartPage />
        </CartContext.Provider>
    );
};

describe('CartPage Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('deve lançar erro se o CartContext não estiver presente', () => {
        expect(() => render(<CartPage />)).toThrow('CartContext must be used within a CartProvider');
    });

    it('deve renderizar o carrinho com itens corretamente', () => {
        renderWithCartContext(mockCartItems);
        
        expect(screen.getByText('Your Cart')).toBeInTheDocument();
        expect(screen.getByText('Product 1')).toBeInTheDocument();
        expect(screen.getByText('Product 2')).toBeInTheDocument();
        expect(screen.getByText('Price: $10.00')).toBeInTheDocument();
        expect(screen.getByText('Price: $20.00')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /checkout/i })).toBeInTheDocument();
    });

    it('deve exibir mensagem de carrinho vazio quando não houver itens', () => {
        renderWithCartContext([]);
        
        expect(screen.getByText('Your cart is empty.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /checkout/i })).not.toBeInTheDocument();
    });

    it('deve mostrar o CheckoutModal ao clicar no botão Checkout', async () => {
        renderWithCartContext(mockCartItems);
        
        const checkoutBtn = screen.getByRole('button', { name: /checkout/i });
        fireEvent.click(checkoutBtn);
        
        // Usamos findBy para esperar a renderização do modal pelo estado
        const modal = await screen.findByTestId('checkout-modal');
        expect(modal).toBeInTheDocument();
    });

    it('deve fechar o CheckoutModal ao clicar no botão Cancelar', async () => {
        renderWithCartContext(mockCartItems);
        
        const checkoutBtn = screen.getByRole('button', { name: /checkout/i });
        fireEvent.click(checkoutBtn);
        
        // Aguarda o modal aparecer
        const modal = await screen.findByTestId('checkout-modal');
        
        const cancelBtn = screen.getByTestId('cancel-checkout');
        fireEvent.click(cancelBtn);
        
        expect(screen.queryByTestId('checkout-modal')).not.toBeInTheDocument();
    });

    it('deve processar o pedido com sucesso ao confirmar o checkout', async () => {
        const clearCartMock = vi.fn();
        renderWithCartContext(mockCartItems, clearCartMock);
        
        // Fluxo: Clique Checkout
        const checkoutBtn = screen.getByRole('button', { name: /checkout/i });
        fireEvent.click(checkoutBtn);
        
        // Aguarda o botão de confirmação aparecer no modal
        const confirmBtn = await screen.findByTestId('confirm-checkout');
        fireEvent.click(confirmBtn);
        
        // Verificações de Sucesso
        expect(screen.getByText('Your order has been processed!')).toBeInTheDocument();
        expect(clearCartMock).toHaveBeenCalled();
    });

    it('deve lidar com uma grande quantidade de itens (Edge Case)', () => {
        const manyItems = Array.from({ length: 50 }, (_, i) => ({
            id: i.toString(),
            name: `Product ${i}`,
            price: 10.00,
            quantity: 1,
            image: 'img.jpg',
            reviews: [],
            inStock: true
        }));
        
        renderWithCartContext(manyItems);
        
        expect(screen.getByText('Your Cart')).toBeInTheDocument();
        expect(screen.getByText('Product 0')).toBeInTheDocument();
        expect(screen.getByText('Product 49')).toBeInTheDocument();
    });

    it('deve lidar com produtos de preço zero (Edge Case)', () => {
        const freeItems = [{
            id: '0',
            name: 'Freebie',
            price: 0.00,
            quantity: 1,
            image: 'free.jpg',
            reviews: [],
            inStock: true
        }];
        
        renderWithCartContext(freeItems);
        
        expect(screen.getByText('Price: $0.00')).toBeInTheDocument();
    });
});