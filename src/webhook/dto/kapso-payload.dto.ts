export interface KapsoMediaItem {
  url?: string;
  mime_type?: string;
  base64?: string;
}

export interface KapsoInboundPayload {
  message_id?: string;
  from?: string;
  text?: string;
  media?: KapsoMediaItem[];
  type?: 'text' | 'image' | 'document' | 'audio';
}

export interface TestRequestBody {
  phone: string;
  message: string;
  media_url?: string;
  media_mime_type?: string;
}
