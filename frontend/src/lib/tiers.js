// Tier ordering + access helpers.
// Backend mirror: TIER_RANK = {"free": 0, "solo": 1, "tactical": 2, "command": 3, "strategic": 4}

export const TIER_RANK = {
    free: 0,
    solo: 1,
    tactical: 2,
    command: 3,
    strategic: 4,
};

export const TIER_LABEL = {
    free: "Free",
    solo: "Solo",
    tactical: "Tactical",
    command: "Command",
    strategic: "Strategic",
};

export function tierRank(tier) {
    return TIER_RANK[(tier || "free").toLowerCase()] ?? 0;
}

export function canAccessTier(userTier, requiredTier) {
    return tierRank(userTier) >= tierRank(requiredTier);
}

export function tierLabel(tier) {
    return TIER_LABEL[(tier || "free").toLowerCase()] || "Free";
}
