import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Account {
    deposited: number;
    balance: number;
    isActive: boolean;
    earnings: number;
}
export interface PortfolioAsset {
    currentPrice: number;
    currency: string;
    amount: number;
}
export interface UserProfile {
    name: string;
}
export interface Transaction {
    id: bigint;
    status: TransactionStatus;
    priceAtTime: number;
    user: Principal;
    assetAmount: number;
    usdValue: number;
    currency?: string;
    timestamp: bigint;
    txType: TransactionType;
}
export enum TransactionStatus {
    completed = "completed",
    failed = "failed"
}
export enum TransactionType {
    buy = "buy",
    withdraw = "withdraw",
    sell = "sell",
    deposit = "deposit"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    buyAsset(currency: string, usdAmount: number): Promise<boolean>;
    createUserProfile(name: string): Promise<void>;
    deposit(amount: number): Promise<void>;
    getAccount(): Promise<Account>;
    getAccountDetails(): Promise<Account>;
    getAllTransactions(): Promise<Array<Transaction>>;
    getBalance(): Promise<number>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getMarketPrices(): Promise<Array<[string, number, number]>>;
    getPortfolio(): Promise<Array<PortfolioAsset>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    getUserTransactions(user: Principal): Promise<Array<Transaction>>;
    initializeMarketPrices(): Promise<void>;
    isCallerAdmin(): Promise<boolean>;
    sellAsset(currency: string, assetAmount: number): Promise<boolean>;
    updateUserProfile(name: string): Promise<void>;
    withdraw(amount: number): Promise<boolean>;
}
