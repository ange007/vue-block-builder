import { TBaseSchemaElementClass } from './core/interfaces';
import { getRegisteredBlock, listByCategory } from './core/PluginRegistry';

// Import index files for their side-effect: registerPlugin() calls
import './elements';
import './sections';
import './blocks';

export default function usePageBuilder() {
  const getElementComponents = () => listByCategory('element');
  const getSectionComponents = () => listByCategory('section').filter(Cls => Cls._canBeInserted === true);
  const getBlockComponents = () => listByCategory('block');

  const getComponent = (key: string): TBaseSchemaElementClass | undefined => {
    return getRegisteredBlock(key);
  };

  return {
    getElementComponents,
    getSectionComponents,
    getBlockComponents,
    getComponent
  };
}
