
export type UserType = 'client' | 'artisan' | 'admin';
export type ReservationStatus = 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  avatar_url?: string;
  user_type: UserType;
  created_at: string;
}

export interface Artisan {
  id: string;
  user_id: string;
  speciality: string;
  experience_years?: number;
  certifications?: string[];
  description?: string;
  hourly_rate?: number;
  address?: string;
  city: string;
  latitude?: number;
  longitude?: number;
  is_verified: boolean;
  is_available: boolean;
  rating: number;
  total_reviews: number;
  profile?: Profile; // Joined data
}

export interface Service {
  id: string;
  artisan_id: string;
  name: string;
  description?: string;
  price?: number;
  duration_minutes?: number;
  is_active: boolean;
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
  is_read: boolean;
}

export interface Review {
  id: string;
  reservation_id: string;
  client_id: string;
  artisan_id: string;
  rating: number;
  comment?: string;
  created_at: string;
  client?: Profile;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  content: string;
  type: 'reservation' | 'message' | 'payment' | 'system';
  is_read: boolean;
  created_at: string;
}

export interface Reservation {
  id: string;
  client_id: string;
  artisan_id: string;
  service_id?: string;
  reservation_date: string;
  status: ReservationStatus;
  address: string;
  description?: string;
  total_price?: number;
  payment_status: PaymentStatus;
  created_at: string;
  artisan?: Artisan; // Joined
  client?: Profile; // Joined client profile
  profile?: Profile; // Joined
}