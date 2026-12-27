import BaseElement from '../core/BaseElement';
import type { IBaseSchemaElement } from '../core/interfaces';

export default class TeamMember extends BaseElement {
  static _identifier = 'team-member';

  public canBeInsertedInto(parent: IBaseSchemaElement): boolean {
    return parent?.getIdentifier() === 'team';
  }

  static getEditTemplate(): Promise<any> | undefined {
    return undefined;
  }
  static getRenderTemplate(): Promise<any> | undefined {
    return undefined;
  }

  static getIcon(): string | undefined {
    return 'person-circle';
  }
  static getTitle(): string | undefined {
    return 'Team Member';
  }
  static getDescription(): string | undefined {
    return '';
  }

  public canBeInserted(): boolean {
    return false;
  }
  public canBeSelected(): boolean {
    return true;
  }

  public getEditOptionsMainTab(): Record<string, unknown>[] {
    return [
      { type: 'text', key: 'photo', label: this.$t('page-builder.blocks.team-member.fields.photo') },
      {
        type: 'text',
        key: 'name',
        label: this.$t('page-builder.blocks.team-member.fields.name'),
        rules: 'required',
        multiLang: true
      },
      { type: 'text', key: 'role', label: this.$t('page-builder.blocks.team-member.fields.role'), multiLang: true },
      { type: 'editor', key: 'bio', label: this.$t('page-builder.blocks.team-member.fields.bio'), multiLang: true },
      { type: 'text', key: 'linkedin', label: this.$t('page-builder.blocks.team-member.fields.linkedin') },
      { type: 'text', key: 'twitter', label: this.$t('page-builder.blocks.team-member.fields.twitter') },
      { type: 'text', key: 'github', label: this.$t('page-builder.blocks.team-member.fields.github') }
    ];
  }

  public getDefaultSchema() {
    return {
      data: {
        main: {
          photo: '',
          name: { en: 'Jane Doe', uk: 'Марія Іваненко' },
          role: { en: 'Product Designer', uk: 'Продуктовий дизайнер' },
          bio: { en: '<p>Short bio goes here.</p>', uk: '<p>Коротка біографія.</p>' },
          linkedin: '',
          twitter: '',
          github: ''
        }
      }
    };
  }
}
