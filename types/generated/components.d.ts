import type { Schema, Struct } from '@strapi/strapi';

export interface SharedMedia extends Struct.ComponentSchema {
  collectionName: 'components_shared_media';
  info: {
    displayName: 'Media';
    icon: 'file-video';
  };
  attributes: {
    file: Schema.Attribute.Media<'images' | 'files' | 'videos'>;
  };
}

export interface SharedRichText extends Struct.ComponentSchema {
  collectionName: 'components_shared_rich_texts';
  info: {
    description: '';
    displayName: 'Rich text';
    icon: 'align-justify';
  };
  attributes: {
    body: Schema.Attribute.RichText;
  };
}

export interface SharedSeo extends Struct.ComponentSchema {
  collectionName: 'components_shared_seos';
  info: {
    description: '';
    displayName: 'Seo';
    icon: 'allergies';
    name: 'Seo';
  };
  attributes: {
    metaDescription: Schema.Attribute.Text & Schema.Attribute.Required;
    metaTitle: Schema.Attribute.String & Schema.Attribute.Required;
    shareImage: Schema.Attribute.Media<'images'>;
  };
}

export interface SharedSlider extends Struct.ComponentSchema {
  collectionName: 'components_shared_sliders';
  info: {
    description: '';
    displayName: 'Slider';
    icon: 'address-book';
  };
  attributes: {
    files: Schema.Attribute.Media<'images', true>;
  };
}

export interface TalentFeaturedProject extends Struct.ComponentSchema {
  collectionName: 'components_talent_featured_projects';
  info: {
    description: 'Highlighted project for a talent';
    displayName: 'Featured Project';
  };
  attributes: {
    challenge: Schema.Attribute.RichText;
    client: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 120;
      }>;
    credits: Schema.Attribute.Component<'talent.project-credit', true>;
    description: Schema.Attribute.RichText;
    emoji: Schema.Attribute.String;
    gallery: Schema.Attribute.Media<'images', true>;
    links: Schema.Attribute.Component<'talent.project-link', true>;
    results: Schema.Attribute.RichText;
    segment: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 120;
      }>;
    shortDescription: Schema.Attribute.Text;
    slug: Schema.Attribute.String;
    solution: Schema.Attribute.RichText;
    thumbnail: Schema.Attribute.Media<'images'>;
    timeline: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    title: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 160;
      }>;
  };
}

export interface TalentProjectCredit extends Struct.ComponentSchema {
  collectionName: 'components_talent_project_credits';
  info: {
    description: 'People and roles credited on the project';
    displayName: 'Project Credit';
  };
  attributes: {
    name: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 120;
      }>;
    role: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 120;
      }>;
  };
}

export interface TalentProjectLink extends Struct.ComponentSchema {
  collectionName: 'components_talent_project_links';
  info: {
    description: 'External links related to the featured project';
    displayName: 'Project Link';
  };
  attributes: {
    label: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    type: Schema.Attribute.Enumeration<
      ['BEHANCE', 'SITE', 'VIDEO', 'DRIVE', 'OUTRO']
    > &
      Schema.Attribute.DefaultTo<'OUTRO'>;
    url: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface TalentShowreelItem extends Struct.ComponentSchema {
  collectionName: 'components_talent_showreel_items';
  info: {
    description: 'Showreel card entry';
    displayName: 'Showreel Item';
  };
  attributes: {
    description: Schema.Attribute.Text;
    subtitle: Schema.Attribute.String;
    thumbnail: Schema.Attribute.Media<'images'>;
    title: Schema.Attribute.String & Schema.Attribute.Required;
    type: Schema.Attribute.Enumeration<
      ['IMAGE', 'RENDER_3D', 'CONCEPT', 'BREAKDOWN']
    > &
      Schema.Attribute.DefaultTo<'IMAGE'>;
  };
}

export interface TalentSkillLevel extends Struct.ComponentSchema {
  collectionName: 'components_talent_skill_levels';
  info: {
    description: 'Skill with proficiency level';
    displayName: 'Skill Level';
  };
  attributes: {
    level: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 100;
          min: 0;
        },
        number
      > &
      Schema.Attribute.DefaultTo<0>;
    name: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface TalentTagItem extends Struct.ComponentSchema {
  collectionName: 'components_talent_tag_items';
  info: {
    description: 'Simple label item for repeatable tag lists';
    displayName: 'Tag Item';
  };
  attributes: {
    label: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

declare module '@strapi/strapi' {
  export module Public {
    export interface ComponentSchemas {
      'shared.media': SharedMedia;
      'shared.rich-text': SharedRichText;
      'shared.seo': SharedSeo;
      'shared.slider': SharedSlider;
      'talent.featured-project': TalentFeaturedProject;
      'talent.project-credit': TalentProjectCredit;
      'talent.project-link': TalentProjectLink;
      'talent.showreel-item': TalentShowreelItem;
      'talent.skill-level': TalentSkillLevel;
      'talent.tag-item': TalentTagItem;
    }
  }
}
