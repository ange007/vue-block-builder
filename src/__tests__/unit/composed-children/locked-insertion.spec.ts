import { describe, test, expect, beforeEach } from 'vitest';
import { clearRegistry, registerPlugin } from '../../../core/PluginRegistry';
import Hero from '../../../sections/Hero';
import Cta from '../../../sections/Cta';
import Card from '../../../blocks/Card';
import Section from '../../../sections/Section';
import Header from '../../../elements/Header';
import Text from '../../../elements/Text';
import Image from '../../../elements/Image';
import Button from '../../../elements/Button';
import Badge from '../../../elements/Badge';
import Column from '../../../elements/Column';

beforeEach(() => {
  clearRegistry();
  registerPlugin({ name: 'test', elements: [Header, Text, Image, Button, Badge, Column] as any });
});

describe('allowsManualChildInsertion', () => {
  test('Hero locks children', () => {
    expect(new Hero(undefined, {}).allowsManualChildInsertion()).toBe(false);
  });
  test('Cta locks children', () => {
    expect(new Cta(undefined, {}).allowsManualChildInsertion()).toBe(false);
  });
  test('Card locks children', () => {
    expect(new Card(undefined, {}).allowsManualChildInsertion()).toBe(false);
  });
  test('Section allows children (free-form grid)', () => {
    expect(new Section(undefined, {}).allowsManualChildInsertion()).toBe(true);
  });
});
