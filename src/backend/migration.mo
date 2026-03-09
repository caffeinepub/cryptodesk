import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import Float "mo:core/Float";

module {
  // Old types from previous actor
  type OldPortfolio = Map.Map<Text, Float>;
  type OldUsdBalances = Map.Map<Principal, Float>;

  // Old actor type including now unused variables
  type OldActor = {
    portfolios : Map.Map<Principal, OldPortfolio>;
    usdBalances : OldUsdBalances;
  };

  // New actor type without those variables
  type NewActor = {};

  public func run(_old : OldActor) : NewActor {
    {};
  };
};
