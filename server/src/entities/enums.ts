export enum AppRole {
  ADMIN = "admin",
  USER = "user",
}

export enum OrgRole {
  OWNER = "owner",
  MANAGER = "manager",
  WORKER = "worker",
  ACCOUNTANT = "accountant",
  VET = "vet",
  VIEWER = "viewer",
}

export enum LivestockSpecies {
  CATTLE = "cattle",
  GOAT = "goat",
  SHEEP = "sheep",
  PIG = "pig",
  POULTRY = "poultry",
  OTHER = "other",
}

export enum AnimalSex {
  MALE = "male",
  FEMALE = "female",
}

export enum AnimalStatus {
  ACTIVE = "active",
  SOLD = "sold",
  DECEASED = "deceased",
  CULLED = "culled",
  QUARANTINE = "quarantine",
}

export enum CropCycleStage {
  PLANNED = "planned",
  PLANTED = "planted",
  EMERGED = "emerged",
  VEGETATIVE = "vegetative",
  FLOWERING = "flowering",
  FRUITING = "fruiting",
  MATURE = "mature",
  HARVESTED = "harvested",
  FAILED = "failed",
}

export enum HiveType {
  LANGSTROTH = "langstroth",
  KTBH = "ktbh",
  WARRE = "warre",
  TOP_BAR = "top_bar",
  OTHER = "other",
}

export enum HiveStatus {
  STRONG = "strong",
  BUILDING = "building",
  TREAT = "treat",
  REQUEEN = "requeen",
  COLLAPSED = "collapsed",
}

export enum ForageSeason {
  EARLY = "early",
  MID = "mid",
  PEAK = "peak",
  LATE = "late",
  DEARTH = "dearth",
}

export enum OrchardStatus {
  ESTABLISHING = "establishing",
  PRE_BEARING = "pre_bearing",
  BEARING = "bearing",
  DECLINING = "declining",
  REMOVED = "removed",
}

export enum FlockType {
  BROILER = "broiler",
  LAYER = "layer",
  CHICK = "chick",
  PULLET = "pullet",
  BREEDER = "breeder",
  OTHER = "other",
}

export enum FlockStage {
  ARRIVAL = "arrival",
  BROODING = "brooding",
  REARING = "rearing",
  LAYING = "laying",
  GROW_OUT = "grow_out",
  MOLT = "molt",
  CULLED = "culled",
}

export enum ListingStatus {
  DRAFT = "draft",
  LIVE = "live",
  RESERVED = "reserved",
  SOLD = "sold",
  WITHDRAWN = "withdrawn",
}
