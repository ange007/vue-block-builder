import { registerPlugin, listByCategory, TRegistrableBlock } from '../core/PluginRegistry';

import Section from './Section';
import SectionCard from './SectionCard';
import CardsRow from './CardsRow';
import Hero from './Hero';
import Cta from './Cta';
import Cards from './Cards';
import VerticalCards from './VerticalCards';
import About from './About';
import Faq from './Faq';
import Price from './Price';
import Statistics from './Statistics';
import Slider from './Slider';
import Testimonial from './Testimonial';
import Team from './Team';
import Newsletter from './Newsletter';
import Contacts from './Contacts';
import LogoCloud from './LogoCloud';
import Footer from './Footer';
import AnnouncementBar from './AnnouncementBar';
import Features from './Features';
import Gallery from './Gallery';
import Timeline from './Timeline';
import BlogList from './BlogList';
import Form from './Form';
import Steps from './Steps';
import FeatureRows from './FeatureRows';
import PricingTable from './PricingTable';
import Search from './Search';
import LinkList from './LinkList';
import Comparison from './Comparison';
import Table from './Table';
import GlobalSection from './GlobalSection';

registerPlugin({
  name: 'built-in:sections',
  sections: [
    Section,
    SectionCard,
    CardsRow,
    Hero,
    Cta,
    Cards,
    VerticalCards,
    About,
    Faq,
    Price,
    Statistics,
    Slider,
    Testimonial,
    Team,
    Newsletter,
    Contacts,
    LogoCloud,
    Footer,
    AnnouncementBar,
    Features,
    Gallery,
    Timeline,
    BlogList,
    Form,
    Steps,
    FeatureRows,
    PricingTable,
    Search,
    LinkList,
    Comparison,
    Table,
    GlobalSection
  ] as TRegistrableBlock[]
});

export default function getSectionComponents(): TRegistrableBlock[] {
  return listByCategory('section');
}
