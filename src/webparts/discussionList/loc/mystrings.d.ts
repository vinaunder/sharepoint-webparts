declare interface IDiscussionListWebPartStrings {
  PropertyPaneDescription: string;
  BasicGroupName: string;
  TitleFieldLabel: string;
  ListTitleFieldLabel: string;
  ListTitleFieldDescription: string;
  ListTitleRequired: string;
  TopFieldLabel: string;
  OpenModeFieldLabel: string;
  OpenModePanel: string;
  OpenModeNewTab: string;
  EmptyMessage: string;
  Untitled: string;
  NoReplies: string;
  OneReply: string;
  ManyReplies: string;
  RepliesHeading: string;
  NoRepliesYet: string;
  OpenInSharePoint: string;
  LastActivity: string;
  StartedBy: string;
}

declare module 'DiscussionListWebPartStrings' {
  const strings: IDiscussionListWebPartStrings;
  export = strings;
}
