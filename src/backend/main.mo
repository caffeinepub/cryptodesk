import Map "mo:core/Map";
import Array "mo:core/Array";
import Text "mo:core/Text";
import Float "mo:core/Float";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";
import Iter "mo:core/Iter";
import Migration "migration";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

(with migration = Migration.run)
actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  public type UserRole = AccessControl.UserRole;
  public type TransactionType = {
    #buy;
    #sell;
    #deposit;
    #withdraw;
  };

  public type TransactionStatus = {
    #completed;
    #failed;
  };

  public type Transaction = {
    id : Nat;
    user : Principal;
    txType : TransactionType;
    currency : ?Text;
    assetAmount : Float;
    priceAtTime : Float;
    usdValue : Float;
    timestamp : Int;
    status : TransactionStatus;
  };

  public type MarketPrice = {
    price : Float;
    change24h : Float;
  };

  public type PortfolioAsset = {
    currency : Text;
    amount : Float;
    currentPrice : Float;
  };

  public type Account = {
    balance : Float;
    deposited : Float;
    earnings : Float;
    isActive : Bool;
  };

  public type UserProfile = {
    name : Text;
    // Add other profile fields here as needed
    // email : Text;
    // address : Text;
    // phone : Text;
    // profilePicture : Blob;
  };

  var nextTransactionId = 1;

  let transactions = Map.empty<Principal, Map.Map<Nat, Transaction>>();
  let marketPrices = Map.empty<Text, MarketPrice>();
  let accounts = Map.empty<Principal, Account>();
  let userProfiles = Map.empty<Principal, UserProfile>();

  func getOrInitializeAccount(caller : Principal) : Account {
    switch (accounts.get(caller)) {
      case (null) {
        {
          balance = 0.0;
          deposited = 0.0;
          earnings = 0.0;
          isActive = true;
        };
      };
      case (?account) { account };
    };
  };

  func createAndStoreTransaction(caller : Principal, txType : TransactionType, currency : ?Text, assetAmount : Float, priceAtTime : Float, usdValue : Float, status : TransactionStatus) {
    let transactionId = nextTransactionId;
    nextTransactionId += 1;

    let transaction : Transaction = {
      id = transactionId;
      user = caller;
      txType;
      currency;
      assetAmount;
      priceAtTime;
      usdValue;
      timestamp = Time.now();
      status;
    };

    let existingTxs = switch (transactions.get(caller)) {
      case (null) {
        let newMap = Map.empty<Nat, Transaction>();
        transactions.add(caller, newMap);
        newMap;
      };
      case (?txs) { txs };
    };

    existingTxs.add(transactionId, transaction);
  };

  system func preupgrade() { () };

  system func postupgrade() { () };

  public shared ({ caller }) func createUserProfile(name : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create profiles");
    };

    let profile : UserProfile = { name };
    userProfiles.add(caller, profile);
  };

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func updateUserProfile(name : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update profiles");
    };
    let profile : UserProfile = { name };
    userProfiles.add(caller, profile);
  };

  public query ({ caller }) func getBalance() : async Float {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view balances");
    };
    let account = getOrInitializeAccount(caller);
    account.balance;
  };

  public query ({ caller }) func getAccount() : async Account {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view accounts");
    };
    getOrInitializeAccount(caller);
  };

  public shared ({ caller }) func deposit(amount : Float) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can deposit");
    };
    if (amount <= 0.0) {
      Runtime.trap("Deposit amount must be greater than 0");
    };

    let currentAccount = getOrInitializeAccount(caller);
    let updatedAccount = {
      balance = currentAccount.balance + amount;
      deposited = currentAccount.deposited + amount;
      earnings = currentAccount.earnings;
      isActive = true;
    };

    accounts.add(caller, updatedAccount);
    createAndStoreTransaction(caller, #deposit, null, 0.0, 1.0, amount, #completed);
  };

  public shared ({ caller }) func withdraw(amount : Float) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can withdraw");
    };
    if (amount <= 0.0) {
      Runtime.trap("Withdrawal amount must be greater than 0");
    };

    let currentAccount = getOrInitializeAccount(caller);
    if (currentAccount.balance < amount) {
      createAndStoreTransaction(caller, #withdraw, null, 0.0, 1.0, amount, #failed);
      return false;
    };

    let updatedAccount = {
      balance = currentAccount.balance - amount;
      deposited = currentAccount.deposited;
      earnings = currentAccount.earnings;
      isActive = currentAccount.isActive;
    };

    accounts.add(caller, updatedAccount);
    createAndStoreTransaction(caller, #withdraw, null, 0.0, 1.0, amount, #completed);
    true;
  };

  public shared ({ caller }) func buyAsset(currency : Text, usdAmount : Float) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can buy assets");
    };
    if (usdAmount <= 0.0) {
      Runtime.trap("Buy amount must be greater than 0");
    };

    let currentAccount = getOrInitializeAccount(caller);
    if (currentAccount.balance < usdAmount) {
      createAndStoreTransaction(caller, #buy, ?currency, 0.0, 0.0, usdAmount, #failed);
      return false;
    };

    let price = switch (marketPrices.get(currency)) {
      case (null) { return false };
      case (?mp) { mp.price };
    };
    let assetAmount = usdAmount / price;

    let updatedAccount = {
      balance = currentAccount.balance - usdAmount;
      deposited = currentAccount.deposited;
      earnings = currentAccount.earnings;
      isActive = currentAccount.isActive;
    };

    accounts.add(caller, updatedAccount);
    createAndStoreTransaction(caller, #buy, ?currency, assetAmount, price, usdAmount, #completed);
    true;
  };

  public shared ({ caller }) func sellAsset(currency : Text, assetAmount : Float) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can sell assets");
    };
    if (assetAmount <= 0.0) {
      Runtime.trap("Sell amount must be greater than 0");
    };

    let currentAccount = getOrInitializeAccount(caller);

    let price = switch (marketPrices.get(currency)) {
      case (null) { return false };
      case (?mp) { mp.price };
    };

    let usdValue = assetAmount * price;
    let updatedAccount = {
      balance = currentAccount.balance + usdValue;
      deposited = currentAccount.deposited;
      earnings = currentAccount.earnings;
      isActive = currentAccount.isActive;
    };

    accounts.add(caller, updatedAccount);
    createAndStoreTransaction(caller, #sell, ?currency, assetAmount, price, usdValue, #completed);
    true;
  };

  public query ({ caller }) func getMarketPrices() : async [(Text, Float, Float)] {
    let iter = marketPrices.entries();
    iter.map(func((currency, mp)) { (currency, mp.price, mp.change24h) }).toArray();
  };

  public query ({ caller }) func getAllTransactions() : async [Transaction] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can view all transactions");
    };

    let resultArray = transactions.entries().foldLeft(
      [] : [Transaction],
      func(acc, (_, userTxs)) {
        let userArray = userTxs.values().toArray();
        acc.concat(userArray);
      },
    );

    resultArray;
  };

  public query ({ caller }) func getUserTransactions(user : Principal) : async [Transaction] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can view user transactions");
    };
    switch (transactions.get(user)) {
      case (null) { return [] };
      case (?userTxs) { userTxs.values().toArray() };
    };
  };

  public query ({ caller }) func getPortfolio() : async [PortfolioAsset] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view portfolios");
    };
    [];
  };

  public query ({ caller }) func getAccountDetails() : async Account {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view account details");
    };
    getOrInitializeAccount(caller);
  };

  public shared ({ caller }) func initializeMarketPrices() : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can initialize market prices");
    };
    marketPrices.add("BTC", { price = 65000.0; change24h = 2.34 });
    marketPrices.add("ETH", { price = 3500.0; change24h = 1.87 });
    marketPrices.add("SOL", { price = 150.0; change24h = 4.12 });
    marketPrices.add("BNB", { price = 580.0; change24h = -0.95 });
    marketPrices.add("ADA", { price = 0.45; change24h = -1.23 });
    marketPrices.add("XRP", { price = 0.60; change24h = 3.45 });
  };
};
