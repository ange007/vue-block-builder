import { registerPlugin, registerFallbackBlock, listByCategory, TRegistrableBlock } from '../core/PluginRegistry';

import Header from './Header';
import Column from './Column';
import Raw from './Raw';
import Text from './Text';
import Image from './Image';
import Button from './Button';
import Badge from './Badge';
import Video from './Video';
import Unknown from './Unknown';

registerPlugin({
  name: 'built-in:elements',
  elements: [Column, Header, Raw, Text, Image, Button, Badge, Video] as TRegistrableBlock[]
});

// Not in the plugin list above: it must never appear in the Insert modal.
registerFallbackBlock(Unknown as TRegistrableBlock);

export default function getElementComponents(): TRegistrableBlock[] {
  return listByCategory('element');
}
