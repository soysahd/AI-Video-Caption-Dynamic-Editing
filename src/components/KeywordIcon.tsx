import React from 'react';
import {
  Calendar,
  Lightbulb,
  Briefcase,
  Camera,
  Scissors,
  DollarSign,
  TrendingUp,
  Film,
  Rocket,
  Clock,
  Target,
  CheckCircle2,
  Heart,
  Mic,
  Sparkles,
  Laptop,
  Users,
  Zap,
} from 'lucide-react';

export const ICON_KEYWORDS = [
  'calendar',
  'idea',
  'work',
  'camera',
  'filming',
  'editing',
  'money',
  'chart',
  'rocket',
  'clock',
  'target',
  'check',
  'heart',
  'mic',
  'laptop',
  'users',
  'zap',
  'sparkles',
] as const;

interface KeywordIconProps {
  keyword?: string;
  className?: string;
  strokeWidth?: number;
}

export function inferKeywordFromText(text: string): string | undefined {
  const lower = text.toLowerCase();
  if (/calendar|schedule|day|week|month|time|date|plan/.test(lower)) return 'calendar';
  if (/idea|think|brain|concept|tip|secret|mind/.test(lower)) return 'idea';
  if (/work|build|grind|hustle|job|task|action/.test(lower)) return 'work';
  if (/camera|shoot|record|photo|lens/.test(lower)) return 'camera';
  if (/film|video|reel|clip|movie/.test(lower)) return 'filming';
  if (/edit|cut|trim|caption|montage/.test(lower)) return 'editing';
  if (/money|cash|earn|profit|income|revenue|dollar|\$|paid/.test(lower)) return 'money';
  if (/chart|grow|growth|scale|stat|metric|analytics|result/.test(lower)) return 'chart';
  if (/launch|rocket|viral|fast|boost|explode/.test(lower)) return 'rocket';
  if (/clock|minute|second|hour|daily|60/.test(lower)) return 'clock';
  if (/target|goal|focus|hook|audience/.test(lower)) return 'target';
  if (/check|done|ready|step|success|win/.test(lower)) return 'check';
  if (/heart|love|care|health|family/.test(lower)) return 'heart';
  if (/mic|speak|voice|audio|podcast/.test(lower)) return 'mic';
  if (/laptop|code|app|tool|ai|screen/.test(lower)) return 'laptop';
  if (/user|people|team|community|follow/.test(lower)) return 'users';
  if (/zap|energy|power|instant/.test(lower)) return 'zap';
  return undefined;
}

export const KeywordIcon: React.FC<KeywordIconProps> = ({
  keyword,
  className = 'w-5 h-5',
  strokeWidth = 2.2,
}) => {
  const key = (keyword || '').toLowerCase().trim();

  switch (key) {
    case 'calendar':
      return <Calendar className={className} strokeWidth={strokeWidth} />;
    case 'idea':
      return <Lightbulb className={className} strokeWidth={strokeWidth} />;
    case 'work':
      return <Briefcase className={className} strokeWidth={strokeWidth} />;
    case 'camera':
      return <Camera className={className} strokeWidth={strokeWidth} />;
    case 'filming':
      return <Film className={className} strokeWidth={strokeWidth} />;
    case 'editing':
      return <Scissors className={className} strokeWidth={strokeWidth} />;
    case 'money':
      return <DollarSign className={className} strokeWidth={strokeWidth} />;
    case 'chart':
      return <TrendingUp className={className} strokeWidth={strokeWidth} />;
    case 'rocket':
      return <Rocket className={className} strokeWidth={strokeWidth} />;
    case 'clock':
      return <Clock className={className} strokeWidth={strokeWidth} />;
    case 'target':
      return <Target className={className} strokeWidth={strokeWidth} />;
    case 'check':
      return <CheckCircle2 className={className} strokeWidth={strokeWidth} />;
    case 'heart':
      return <Heart className={className} strokeWidth={strokeWidth} />;
    case 'mic':
      return <Mic className={className} strokeWidth={strokeWidth} />;
    case 'laptop':
      return <Laptop className={className} strokeWidth={strokeWidth} />;
    case 'users':
      return <Users className={className} strokeWidth={strokeWidth} />;
    case 'zap':
      return <Zap className={className} strokeWidth={strokeWidth} />;
    case 'sparkles':
    default:
      return <Sparkles className={className} strokeWidth={strokeWidth} />;
  }
};
