import * as React from 'react';
import * as ReactDom from 'react-dom';
import { Version } from '@microsoft/sp-core-library';
import {
  BaseClientSideWebPart,
  IPropertyPaneConfiguration,
  PropertyPaneDropdown,
  PropertyPaneSlider,
  PropertyPaneTextField,
  PropertyPaneToggle
} from '@microsoft/sp-webpart-base';
import * as strings from 'AnnouncementListWebPartStrings';
import { IBaseListWebPartProps } from '../../shared/models/IListServiceModels';
import { MAX_TOP, normalizeTop } from '../../shared/services/ODataHelpers';
import AnnouncementList, { IAnnouncementListProps } from './components/AnnouncementList';
import { AnnouncementService } from './services/AnnouncementService';

export interface IAnnouncementListWebPartProps extends IBaseListWebPartProps {
  hideExpired: boolean;
}

export default class AnnouncementListWebPart extends BaseClientSideWebPart<IAnnouncementListWebPartProps> {
  private _service: AnnouncementService;

  protected onInit(): Promise<void> {
    return super.onInit().then(() => {
      this._service = new AnnouncementService(this.context.spHttpClient, this.context.pageContext.web.absoluteUrl);
    });
  }

  public render(): void {
    const element: React.ReactElement<IAnnouncementListProps> = React.createElement(AnnouncementList, {
      title: this.properties.title,
      listTitle: (this.properties.listTitle || '').trim(),
      top: normalizeTop(this.properties.top),
      hideExpired: this.properties.hideExpired !== false,
      openMode: this.properties.openMode === 'newTab' ? 'newTab' : 'panel',
      service: this._service
    });

    ReactDom.render(element, this.domElement);
  }

  protected onDispose(): void {
    ReactDom.unmountComponentAtNode(this.domElement);
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  /** Botão "Aplicar": evita uma requisição por tecla digitada no nome da lista. */
  protected get disableReactivePropertyChanges(): boolean {
    return true;
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          header: { description: strings.PropertyPaneDescription },
          groups: [
            {
              groupName: strings.BasicGroupName,
              groupFields: [
                PropertyPaneTextField('title', {
                  label: strings.TitleFieldLabel
                }),
                PropertyPaneTextField('listTitle', {
                  label: strings.ListTitleFieldLabel,
                  description: strings.ListTitleFieldDescription,
                  onGetErrorMessage: (value: string) => (value || '').trim() ? '' : strings.ListTitleRequired
                }),
                PropertyPaneSlider('top', {
                  label: strings.TopFieldLabel,
                  min: 1,
                  max: MAX_TOP,
                  step: 1,
                  showValue: true
                }),
                PropertyPaneToggle('hideExpired', {
                  label: strings.HideExpiredFieldLabel,
                  onText: strings.HideExpiredOn,
                  offText: strings.HideExpiredOff
                }),
                PropertyPaneDropdown('openMode', {
                  label: strings.OpenModeFieldLabel,
                  options: [
                    { key: 'panel', text: strings.OpenModePanel },
                    { key: 'newTab', text: strings.OpenModeNewTab }
                  ]
                })
              ]
            }
          ]
        }
      ]
    };
  }
}
