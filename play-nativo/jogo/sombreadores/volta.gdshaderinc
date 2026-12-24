// O cenário inteiro fica parado na memória: quem anda é só o número "andou". O que passa da câmera reaparece lá no fundo.
uniform float andou = 0.0;
const float VOLTA = 132.0;
const float FIM = 20.0;
float volta(float z) { return FIM - mod(FIM - z - andou, VOLTA) - z; }
