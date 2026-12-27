import usePageBuilder from '../usePageBuilder';
import {
  IBaseElement,
  TBaseElementStructure,
  IBaseSchemaElement,
  TBaseElementClass,
  TBaseSchemaElementClass
} from './interfaces';
import { ISchemaElementList, SchemaElementList, SchemaParser } from '../core/SchemaParser';

const { getComponent } = usePageBuilder();

export default class PageBuilder extends SchemaParser {}
