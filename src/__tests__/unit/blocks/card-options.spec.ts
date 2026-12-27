import { describe, test, expect } from 'vitest';
import Card from '../../../blocks/Card';

describe('Card — options', () => {
  test('getEditOptionsMainTab includes hover-effect select', () => {
    const card = new Card(undefined, {});
    const opts = card.getEditOptionsMainTab() as any[];
    const field = opts.find(o => o.key === 'hover-effect');

    expect(field).toBeDefined();
    expect(field.type).toBe('select');
    expect(Object.keys(field.items)).toEqual(['none', 'lift', 'scale', 'glow']);
  });

  test('readClasses returns empty array when hover-effect is none', () => {
    const card = new Card(undefined, { data: { main: { 'hover-effect': 'none' } } });

    expect(card.readClasses()).toEqual([]);
  });

  test('readClasses returns empty array when hover-effect absent', () => {
    const card = new Card(undefined, {});

    expect(card.readClasses()).toEqual([]);
  });

  test('readClasses returns pb-card-hover-lift for lift', () => {
    const card = new Card(undefined, { data: { main: { 'hover-effect': 'lift' } } });

    expect(card.readClasses()).toEqual(['pb-card-hover-lift']);
  });

  test('readClasses returns pb-card-hover-scale for scale', () => {
    const card = new Card(undefined, { data: { main: { 'hover-effect': 'scale' } } });

    expect(card.readClasses()).toEqual(['pb-card-hover-scale']);
  });

  test('readClasses returns pb-card-hover-glow for glow', () => {
    const card = new Card(undefined, { data: { main: { 'hover-effect': 'glow' } } });

    expect(card.readClasses()).toEqual(['pb-card-hover-glow']);
  });
});
