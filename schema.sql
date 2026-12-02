CREATE TABLE IF NOT EXISTS tours (
  stt INTEGER PRIMARY KEY,
  name TEXT,
  destination TEXT,
  transport TEXT,
  duration TEXT,
  price INTEGER,
  price_text TEXT,
  url TEXT,
  program_url TEXT,
  combo INTEGER,
  image TEXT,
  code TEXT,
  intro TEXT,
  -- itinerary va notes luu dang JSON: itinerary = [{"day":"Ngay 1","text":"..."}], notes = ["..."]
  itinerary TEXT,
  notes TEXT
);
