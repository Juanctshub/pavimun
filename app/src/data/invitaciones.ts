/**
 * Invitaciones privadas a la Mesa Directiva.
 *
 * El enlace es `/carta/<token>`, donde `token` es aleatorio y NO se guarda
 * en este repositorio. Aquí solo vive su hash SHA-256, que además es la
 * clave AES-GCM del bloque cifrado con los datos personales del invitado.
 * El repo es público: sin el enlace nadie puede leer el nombre, el cargo
 * ni los mensajes de respuesta.
 *
 * Para emitir una nueva invitación: `node scripts/nueva-invitacion.mjs`
 * (imprime el enlace y el bloque que hay que pegar abajo).
 */
export type Invitacion = {
  nombre: string;
  cargo: string;
  comiteCodigo: string;
  comite: string;
  evento: string;
  fecha: string;
  ciudad: string;
  /** Números de WhatsApp en formato internacional, sin '+' ni espacios. */
  rsvp: readonly string[];
  mensajeAceptar: string;
  mensajeInfo: string;
};

/** Registro público: ningún dato personal en claro. */
export type RegistroInvitacion = Omit<
  Invitacion,
  'nombre' | 'cargo' | 'mensajeAceptar' | 'mensajeInfo'
> & {
  /** IV de 12 bytes, en hexadecimal. */
  iv: string;
  /** AES-GCM (ciphertext + tag), en hexadecimal. */
  cifrado: string;
};

export const INVITACIONES_POR_HASH: Record<string, RegistroInvitacion> = {
  '24cf30594e4d46ac0e2b53e9694fda91f3737cd1dcb5e75cfa74b66406a432e2': {
    comiteCodigo: 'BIS',
    comite: 'BIS · Crisis Financiera de 2008',
    evento: 'PAVIMUN II Edición',
    fecha: '2, 3 y 4 de abril de 2027',
    ciudad: 'Barquisimeto',
    rsvp: ['584121504444', '584122937583'],
    iv: 'fc2f3bb70c23cf9faa8e0f35',
    cifrado:
      '594aef6c9c234fa98259668f739a453cae22f7303d1265b00a4e09b9367175b9a75db915523ed6f16d39a9f1ab56c5d1f2743f28225811cb0b70577134b5b28b675455fafc0f462c7eaa6799ffc485145ab956381664fe177543d36171b96fdd3fa0e6c8b18115fd432cb00826f2f760da18f131d40c076dec242fffda322308ae9c957227055b0e63c181e78716fa663826863a86e02abc5ec8277c8e9fb538316329837e54a8f696d19169211f5d71bef3137f7fc2c1e876cd0aa308f346ed524ed1405f13180055325afd270f324ae346eb92f99173559af87dafdac54cae1ef8a8a6e6d498f18772b87cea7873dd8896def9c634b5358dca0f6b2891f134250db5c673d55130c94f4936b376f917bb3150eda95dd8077542273986b809b85f66ea55199088636a49558239fa26f8f98376d829bf9b6a6230a132b5fcd2606eb179f8b7af49',
  },
  '5878088950aa2f45a9b433360404bfcc483ea56cca3a529264b9e31c6f7b729c': {
    comiteCodigo: 'BIS',
    comite: 'BIS · Crisis Financiera de 2008',
    evento: 'PAVIMUN II Edición',
    fecha: '2, 3 y 4 de abril de 2027',
    ciudad: 'Barquisimeto',
    rsvp: ['584121504444', '584122937583'],
    iv: '560cd3d1fe84c36bcf7a7d2e',
    cifrado:
      '10b0673129cba419626cacccee9e8481c7beca5c2fe9936ed34fa51866b78f012baa25a3dc08300e7c1d3a6eaa19ed2fb3d88f3be47d4b7db21c6bc695295146fc0faad10f5fdc2314219b4d3e59613470fdde98bcae4c175fa52097990347aef308ef74c4733d0d52286abd836dc012288b29c49f7db3762c254a6c8167b902ca10df64d60a4e9385b7cd65a10e133d125c9e64dea7bf5cd821085772ca8aed534c4148184116a366a2ca698bc7feec9d40e7b809aaa8ec284bda31b4357679b8093713b404553f60263c405858a63989074461753abda37285a63cb869366ed960a4141ea61d7aeda40c20600b219e6a0b00f82573f47f8126d6dc2c8c98ae52fc563c9021a1c23c91c1e5b2031d388b3f1b9f07cf87ea5148498136dbf5391b9c9bf9ab185db5b3c7ee36eb204bfae174efd262d26cf3e4f476c4fa3af6e21e395b1efd276416',
  },
  '81bb46222d6f892f778cd36b9d9d73a9c903fa2d4970b6a3c2801a2a8e52eeeb': {
    comiteCodigo: 'BIS',
    comite: 'BIS · Crisis Financiera de 2008',
    evento: 'PAVIMUN II Edición',
    fecha: '2, 3 y 4 de abril de 2027',
    ciudad: 'Barquisimeto',
    rsvp: ['584121504444', '584122937583'],
    iv: '665c58cc59ecf89fab3c3d1d',
    cifrado:
      'd19bb8909ae6c358ced383647bb82f7464414bc3149c168a7a06c0b4cf63b3b97443e998da0545d72b9e45b0c31e09f25175f64166d67527e430e923718e7686d9e34311c5fe3bbb0bffb19083c906f1c8363f682e14cc85c29755409d50cdd84e4461e8788f3e74fc5b8db7c9ef0c0c6df03e063104c1e5475c379e97cacb2ae134d75a9f790064b81a7fa654eb199fc7e8813063274631f0eb0fc7d3cf314256941c286a261f8392ce9a2dfe11b3a8c13a47e7554d1b41253820cc519fbae6a3c8041bbf8d5e4483f448fa5c9b41147383cad439d6e86bb1eac862fe8e0482220bff7314a4380cf56c8827152d750c1d0d640b9eb9a7fce68549ea65d16187b4a2a0277ef98c5711185d6b5972f4eaffe18d7d96b93165580af698c35d5cbc8bf048fc52fe59779294feb6ec1f7ac5938a259f5bb0',
  },
  'b2ad4b4358267bae075a96911f60e2977e1d9cd2c8276b75e18755acb73bc306': {
    comiteCodigo: 'INV',
    comite: 'Investigación · Incidente del paso Dyatlov',
    evento: 'PAVIMUN II Edición',
    fecha: '2, 3 y 4 de abril de 2027',
    ciudad: 'Barquisimeto',
    rsvp: ['584121504444', '584122937583'],
    iv: '91b4b534be7b4687d02740c9',
    cifrado:
      '5c916dd233b356f84f09127d11b98bdb22b7ebec2075994e1b97056373b0d136b17c401beb7a487b58daa0de5bcf90a48c3a4bb9839cad66f915c23256e9d1972770af54a3199f5fe065a1747433d1f8b2313d0b157c195682da03877f179bb8b96ffcd83399c48439d9cb6dbd603d55dfbdff6557d489489cdc90ee1ea0a1be524f2accd45aa8d113df8ed6f58d2b298a9f42495e60317b270f15c57306dffdac8383801200f5c534bda6146d9026c918b12979f76da08bfc8cee47fc84b3743ac0aeb54beda9a2348d1b3b741b873f69158fe6df4063225b5eb6050ecfea9a92521dc31af70c7b64f76362988c40eb627307eda6741f147cb1e0589484e60898231d7d72d7faa3415da2fb59d3c359685dcd36543357d09704a5ff2c9722b229ead3e252ef82b33ede6fdcd23184a51d70aa6378326d35b0371cf68b32d04ac611a0fbcbf0c4e430d54bfafa67126cabcfcb16357b2871afd5e2d68b423f9952',
  },
  'e63fe7f2a9884a55324629c5ffe9a43996df41793f0996d80c72ca1cfed1f342': {
    comiteCodigo: 'INV',
    comite: 'Investigación · Incidente del paso Dyatlov',
    evento: 'PAVIMUN II Edición',
    fecha: '2, 3 y 4 de abril de 2027',
    ciudad: 'Barquisimeto',
    rsvp: ['584121504444', '584122937583'],
    iv: 'e0a38f1f71dc104f0b22c73f',
    cifrado:
      'b0721cd1bdd9409400dcb3c8c8b587cd347f95d0e0f1f7c936a8584975ea428f0d43f6c88f8d7208cea91b656990dd3ff649eb0cfd18fc290cccb3e447dc4dd13956041b9e2adf4b21107c0828f73da7bfff5d93014d788185c90082bd028ec2ebd9a314e747f6cd82fb36b151523bdd03160bc703d2b8d50c1f4843f0e51c29a19dc3026b137437900552e5ffc2e9d43bf1d21e55acdd0b1b60ff642572fa27eb9c195a4f812fe314ab5203517c009b988513f8e1611580849463ab1d526e731d81320d4b1b4a49dc519d45e8dcd90f56c449d2f84b7b91b7e30e3ebb8136d0202fd7bd20a10de2fd0d9b0b6a71c8a92af496f405536d3ae9bf8d59abc1e9a41c4433b7978f84886fbb0fe7b5537fcd841ce299159bbf6929cc8e38072c94862c50554ae6e1f247e869054a53f90d6cfff2b0b2b55e6c4c1ec146f0345e02ca87c3a3fa45f7706655317b729f42a582a9b97b18c8f86ebaa4fcbd6f89',
  },
  '54063803ef9ee0884cbb7c3c7fe6142568cd477bf78a92ab4b19723523345341': {
    comiteCodigo: 'INV',
    comite: 'Investigación · Incidente del paso Dyatlov',
    evento: 'PAVIMUN II Edición',
    fecha: '2, 3 y 4 de abril de 2027',
    ciudad: 'Barquisimeto',
    rsvp: ['584121504444', '584122937583'],
    iv: '79fc848f9193d454650cc77a',
    cifrado:
      '7d22e244273353f159c6d46b7e84dda30392fea0f5af9efcb83db168283c7690196d7304cf044987b5c643ccdef16a7bb8d74698a082b241b40cc94cb8813d986bc8bdddd1d0d1b89b635ac27155f925d3c1fa2e255ad66048e9521c9132a139d06df8fb7b1d007f578319b03ed4559b5365be8df59d1669fc57cb2dd2c34c3a4b4d5f7c7abd863b0bc10ad69c3580277850016d71cbd242795265a6c63e05dde5c6d51e49c7806ed5e1c60dc39741442213082ffee3ac1715e370a8c503457c3a5a01a12ad1334ceea068007e95b4dc248c6075ea2dce91e5afb06034460801c647dadc37270659e2ca05e8330eee2026de5168ce71f4123372d605bbd6b00d4a68afe79ac4787d90cf7d4ea41402ad8c9994b17e4e07ea2c62bfce12937633f5ebf3ef696d752472bae9b5fc36ce2d8beb8f0edb4ce8eae9c54cfb34817ca88e29de5c10832e020dd123cca700a09ea22ad90f163e529b9cb9e8b667643b287a5c6d1a54cebe7578e5381213e62817',
  },
  '4d1e0fdafdb5c371f4c0e3b5e5b8463cb50f820c5229f293d00d7580537a5ce3': {
    comiteCodigo: 'OEA',
    comite: 'OEA · Manipulación y vulneración de procesos electorales',
    evento: 'PAVIMUN II Edición',
    fecha: '2, 3 y 4 de abril de 2027',
    ciudad: 'Barquisimeto',
    rsvp: ['584121504444', '584122937583'],
    iv: 'e46029b34f0a27752147ace7',
    cifrado:
      'ec5350b68e81ee988921e0b66b9eff8fe67bbd097e14e5541a2758f257a617b2d342e49f898cc202174d61322e81a6b2025dff567b1715f2fcf9fa61448a451b7f0ede1037a840b5d3a26eaa2b12361e3f9a7bf5f1c1fb81e317259f2ec8dd6b720baa096c0d2b5a07d536c923eedb17c2cdd5f35074f6324f0019d58e3860a2b4d2b72efdabf97cac7f868c4357c882b2fa01ff3e7ffdbeb019f76436ee3accd87598104611f2866cfe242571ebadab0bebe130cf8ba11c9487f7b67c4e2ef205766995a2471236fb6f5cebc3182fdd29c757a25226885723ab12648daa78e87f1ee823011bcabd701a16872d827251d0ac27e35f095e20718833052f7aa3094bb93f87ddd7eb4a725df91dbbea49d68cc54284762a68bb5df163486af5545e2ef6b9d9506ffc8b3017e9a7014d42c0dc9cf5a526c50c77a4147b884272101a9ebd51eaec',
  },
  '944e8886dad105e82e6685dcf35f8805392d9711567a109339864db7f2ed4b2d': {
    comiteCodigo: 'OEA',
    comite: 'OEA · Manipulación y vulneración de procesos electorales',
    evento: 'PAVIMUN II Edición',
    fecha: '2, 3 y 4 de abril de 2027',
    ciudad: 'Barquisimeto',
    rsvp: ['584121504444', '584122937583'],
    iv: '52575582af4922d1a6116581',
    cifrado:
      'd5344b872326b249e2c3e9337328ef4b97a01f3b72b48b3c495c317c60ad9953e59669dccffa2ae83382ac33c5ae616bf2c931788f628db83a3dc99f2d5823b68a73e6f08643d9fc7717600df841f5a82250a221ba8b68e5aec4b1f9c8d28c41354e7f3908afb2c6cefb47dca93adad1b1aeaec8b7cd097f6a45ccbb25845258faf776e6cfbd4fb8a719cc2859f5c4901130d75597a5638551a5d05b20462bce80cc4b89ec1391d684ebc580b7537c5728771661544d30e077722c81e06ef24f88a459dae39168edd4a27a0e074ebadf7cd5d3c34cec73f70c76d7eff5911be26da28e91211b80a3c76fd64274e64933dd028f8d4d98d0274ce037f40d52984c1c2ca1bb2e8aa98930e546a418ce7e3297a28e7f0b6e8219b08d8605e66da2f0399ccd2b14b37c7fb88d91f4d7fe10c0d0ea2ff60ae249f411a70e02de580952971e15674d3928ea797c5e22b6c1d510',
  },
  'baec5e910533d849920acf1b9dcfa337b584d5f9051b4aac07f0f0b4910d992b': {
    comiteCodigo: 'OEA',
    comite: 'OEA · Manipulación y vulneración de procesos electorales',
    evento: 'PAVIMUN II Edición',
    fecha: '2, 3 y 4 de abril de 2027',
    ciudad: 'Barquisimeto',
    rsvp: ['584121504444', '584122937583'],
    iv: 'f90d1ebc16fe01f5370eaaf8',
    cifrado:
      '4047b7964314b2b468b2e0fac44cf2d86826fdd82c7c368b3f9bdfe457ea15036c818c7b95dd5c25b99395811588bba2fab89100bc16ebdfdcdea108faea77cf0d2e2bc815c64b3ef05d1d5dce2f29cb66bc6b26ae7e21929649b5e9d78c07d543d98a1e4536f481ec38928d131b7bacc3da0cf4e5bf6246b5ee29dccb1a8d073d7fa26f4ad0144822e16f5d6e874fa91fa78b83af203f9039eecd96551d0235c3c812e76f66d2ded93251be5913919998d25c11d2987c1e5dfe2f8baf64a1d71cf205ce65558e984a998221f4fb12b8210bbc4d8cd63ea5845e4a66c6fd70f06f846607dc2b117288bc5241da38d251cfaae97b4ca7238a14ce9ddc21f5c778ca2772886d9d4b782bc5b9fd379473d70a442419749a0c842b2bb63d85c871691fdfb44741863d02081c3eaf1f3a0eac8f6a335c141b066d6d386413342ec68047a9f0e64954d4b89ae553530c28',
  },
};
