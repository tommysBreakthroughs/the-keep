export type VisionLabel = {
  label: string;
  probability: number;
};

export type AudioNote = {
  dataUrl: string;
  mimeType: string;
  durationSeconds: number;
};

export type SourceCredit = {
  institution?: string;
  title?: string;
  credit?: string;
  url?: string;
};

export type Artifact = {
  id: string;
  name: string;
  dateLabel: string;
  place: string;
  story: string;
  image: string;
  imageAlt: string;
  palette: string[];
  labels: VisionLabel[];
  audio?: AudioNote;
  source?: SourceCredit;
  example?: boolean;
  createdAt: number;
  updatedAt: number;
};

export type Museum = {
  id: string;
  title: string;
  subtitle: string;
  intro: string;
  curatorNote: string;
  accent: string;
  objects: Artifact[];
  createdAt: number;
  updatedAt: number;
};

export type ObjectDraft = {
  name: string;
  dateLabel: string;
  place: string;
  story: string;
  image: string;
  imageAlt: string;
  palette: string[];
  labels: VisionLabel[];
  audio?: AudioNote;
};
