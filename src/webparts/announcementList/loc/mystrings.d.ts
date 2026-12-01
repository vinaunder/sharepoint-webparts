declare interface IAnnouncementListWebPartStrings {
  PropertyPaneDescription: string;
  BasicGroupName: string;
  TitleFieldLabel: string;
  ListTitleFieldLabel: string;
  ListTitleFieldDescription: string;
  ListTitleRequired: string;
  TopFieldLabel: string;
  HideExpiredFieldLabel: string;
  HideExpiredOn: string;
  HideExpiredOff: string;
  OpenModeFieldLabel: string;
  OpenModePanel: string;
  OpenModeNewTab: string;
  EmptyMessage: string;
  Untitled: string;
  ExpiresOn: string;
  ExpiredOn: string;
  OpenInSharePoint: string;
}

declare module 'AnnouncementListWebPartStrings' {
  const strings: IAnnouncementListWebPartStrings;
  export = strings;
}
