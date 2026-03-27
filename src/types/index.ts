// Core type definitions for the Vacation Planning App

export interface Member {
  id: string;
  name: string;
  email: string;
  hasCompletedSurvey: boolean;
  joinedAt: string;
}

export interface DateRange {
  start: string; // ISO date string
  end: string;
}

export interface Preferences {
  memberId: string;
  availability: DateRange[];
  budgetMin: number;
  budgetMax: number;
  destinations: string[];
  regions: string[];
  interests: Interest[];
  constraints: string[];
  flexibleDates: boolean;
  maxFlightHours: number | null;
}

export type Interest =
  | "beach"
  | "party"
  | "culture"
  | "nature"
  | "adventure"
  | "food"
  | "wellness"
  | "skiing"
  | "city";

export interface Group {
  id: string;
  name: string;
  inviteCode: string;
  members: Member[];
  preferences: Preferences[];
  proposals: TravelProposal[];
  votes: Vote[];
  status: GroupStatus;
  createdAt: string;
}

export type GroupStatus =
  | "collecting"    // Collecting preferences
  | "analyzing"     // AI is analyzing
  | "voting"        // Members are voting
  | "decided"       // Final decision made
  | "booking";      // Booking phase

export interface TravelProposal {
  id: string;
  rank: number;
  destination: string;
  country: string;
  dateRange: DateRange;
  estimatedBudgetPerPerson: number;
  reasoning: string;
  highlights: string[];
  flights: FlightOption[];
  accommodations: AccommodationOption[];
  matchScore: number; // 0-100
  dateCompatibility: number; // 0-100, how many members can make it
  membersUnavailable: string[]; // member IDs who can't make this date
}

export interface FlightOption {
  id: string;
  airline: string;
  departureCity: string;
  arrivalCity: string;
  departureTime: string;
  arrivalTime: string;
  price: number;
  currency: string;
  stops: number;
  bookingUrl: string;
}

export interface AccommodationOption {
  id: string;
  name: string;
  type: "hotel" | "apartment" | "hostel" | "villa";
  pricePerNight: number;
  currency: string;
  rating: number;
  reviewCount: number;
  maxGuests: number;
  amenities: string[];
  imageUrl: string;
  bookingUrl: string;
}

export interface Vote {
  memberId: string;
  proposalId: string;
  score: number; // 1-5
  comment?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  memberId?: string;
  timestamp: string;
}

export interface AnalysisResult {
  dateOverlaps: DateRange[];
  budgetRange: { min: number; max: number; average: number };
  topInterests: { interest: Interest; count: number }[];
  topDestinations: { destination: string; count: number }[];
  conflicts: ConflictItem[];
  memberCount: number;
  surveyCompletion: number; // percentage
}

export interface ConflictItem {
  type: "date" | "budget" | "destination" | "constraint";
  description: string;
  affectedMembers: string[];
  severity: "low" | "medium" | "high";
}
