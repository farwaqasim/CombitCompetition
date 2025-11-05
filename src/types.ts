export type Profile = {
  id: string;
  name: string | null;
  email: string;
  university: string | null;
  department: string | null;
  semester: string | null;
  year: number | null;
  avatar_url: string | null;
  created_at: string;
};

export type Group = {
  id: string;
  creator_id: string;
  name: string;
  course_name: string;
  course_code: string;
  description: string;
  topics: string | null;
  is_public: boolean;
  max_capacity: number;
  preferred_location: string | null;
  schedule_pref: string | null;
  created_at: string;
  members_count?: number;
};

export type GroupMembership = {
  id: string;
  user_id: string;
  group_id: string;
  role: 'creator' | 'member';
  status: 'active' | 'removed';
  joined_at: string;
};

export type JoinRequest = {
  id: string;
  user_id: string;
  group_id: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  acted_at: string | null;
};

export type Session = {
  id: string;
  group_id: string;
  title: string;
  agenda: string | null;
  location: string | null;
  start_time: string; // ISO
  end_time: string;   // ISO
  created_by: string;
  status: 'scheduled' | 'canceled';
};

export type RSVP = {
  id: string;
  session_id: string;
  user_id: string;
  status: 'attending' | 'maybe' | 'cannot';
  updated_at: string;
};


