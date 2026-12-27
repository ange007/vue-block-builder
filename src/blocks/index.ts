import { registerPlugin, listByCategory, TRegistrableBlock } from '../core/PluginRegistry';

import Card from './Card';
import FaqItem from './FaqItem';
import PriceCard from './PriceCard';
import SlideItem from './SlideItem';
import TestimonialItem from './TestimonialItem';
import TeamMember from './TeamMember';
import FooterColumn from './FooterColumn';
import IconCard from './IconCard';
import TimelineItem from './TimelineItem';
import BlogPost from './BlogPost';
import StepItem from './StepItem';
import FeatureRow from './FeatureRow';

registerPlugin({
  name: 'built-in:blocks',
  blocks: [
    Card,
    FaqItem,
    PriceCard,
    SlideItem,
    TestimonialItem,
    TeamMember,
    FooterColumn,
    IconCard,
    TimelineItem,
    BlogPost,
    StepItem,
    FeatureRow
  ] as TRegistrableBlock[]
});

export default function getBlockComponents(): TRegistrableBlock[] {
  return listByCategory('block');
}
