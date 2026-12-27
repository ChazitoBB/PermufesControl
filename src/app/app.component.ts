import { Component, OnInit } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  addOutline,
  alertCircleOutline,
  arrowForwardOutline,
  bagHandleOutline,
  cartOutline,
  cashOutline,
  checkmarkCircleOutline,
  clipboardOutline,
  closeOutline,
  createOutline,
  cloudUploadOutline,
  colorPaletteOutline,
  cubeOutline,
  discOutline,
  downloadOutline,
  menuOutline,
  giftOutline,
  homeOutline,
  layersOutline,
  logoWhatsapp,
  peopleOutline,
  personOutline,
  pricetagsOutline,
  refreshOutline,
  ribbonOutline,
  searchOutline,
  settingsOutline,
  shareOutline,
  shieldCheckmarkOutline,
  sparklesOutline,
  starOutline,
  swapHorizontalOutline,
  timeOutline,
  trendingUpOutline,
  walletOutline,
  warningOutline
} from 'ionicons/icons';
import { AppIdentityService } from './services/app-identity.service';
import { AtrasNativoService } from './services/atras-nativo.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent implements OnInit {
  constructor(
    private identidad: AppIdentityService,
    private atrasNativo: AtrasNativoService
  ) {
    addIcons({
      addOutline,
      alertCircleOutline,
      arrowForwardOutline,
      bagHandleOutline,
      cartOutline,
      cashOutline,
      checkmarkCircleOutline,
      clipboardOutline,
      closeOutline,
      createOutline,
      cloudUploadOutline,
      colorPaletteOutline,
      cubeOutline,
      discOutline,
      downloadOutline,
      menuOutline,
      giftOutline,
      homeOutline,
      layersOutline,
      logoWhatsapp,
      peopleOutline,
      personOutline,
      pricetagsOutline,
      refreshOutline,
      ribbonOutline,
      searchOutline,
      settingsOutline,
      shareOutline,
      shieldCheckmarkOutline,
      sparklesOutline,
      starOutline,
      swapHorizontalOutline,
      timeOutline,
      trendingUpOutline,
      walletOutline,
      warningOutline
    });
  }

  async ngOnInit(): Promise<void> {
    await this.identidad.inicializar();
    await this.atrasNativo.iniciar();
  }
}
