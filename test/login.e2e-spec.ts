import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ethers } from 'ethers';
import { AppModule } from './../src/app.module';
import request from 'supertest';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

jest.setTimeout(999999999);
describe('Login spec', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  let accessToken: string;
  let refCode: string;

  it('Should login success', async () => {
    const wallet = ethers.Wallet.createRandom();
    let resp: request.Response;

    resp = await request(app.getHttpServer()).get(
      `/auth/nonce/${wallet.address}`,
    );

    expect(resp.status).toEqual(200);
    const nonce = resp.body.data?.nonce;
    expect(typeof nonce).toEqual('string');

    const signature = await wallet.signMessage(nonce);
    resp = await request(app.getHttpServer()).post('/auth/login').send({
      address: wallet.address,
      signature,
    });
    accessToken = resp.body.data?.accessToken;
    expect(resp.body.status).toEqual(200);
    expect(typeof accessToken).toEqual('string');
  });

  // it('Should login fail if nonce is incorrect', async () => {
  //   const wallet = ethers.Wallet.createRandom();
  //   let resp: request.Response;

  //   resp = await request(app.getHttpServer()).get(
  //     `/auth/nonce/${wallet.address}`,
  //   );

  //   expect(resp.status).toEqual(200);
  //   const nonce = resp.body.data?.nonce;
  //   expect(typeof nonce).toEqual('string');

  //   const signature = await wallet.signMessage('nonce');
  //   resp = await request(app.getHttpServer()).post('/auth/login').send({
  //     address: wallet.address,
  //     signature,
  //   });

  //   expect(resp.status).toEqual(400);
  //   expect(resp.body).toEqual({
  //     status: 400,
  //     message: 'Invalid signature!',
  //     error: 'Invalid signature!',
  //   });
  // });

  // it('Should login fail if nonce is expired', async () => {
  //   const wallet = ethers.Wallet.createRandom();
  //   let resp: request.Response;

  //   resp = await request(app.getHttpServer()).get(
  //     `/auth/nonce/${wallet.address}`,
  //   );

  //   expect(resp.status).toEqual(200);
  //   const nonce = resp.body.data?.nonce;
  //   expect(typeof nonce).toEqual('string');

  //   const signature = await wallet.signMessage(nonce);
  //   await sleep(5000);

  //   resp = await request(app.getHttpServer()).post('/auth/login').send({
  //     address: wallet.address,
  //     signature,
  //   });
  //   expect(resp.status).toEqual(400);
  //   expect(resp.body).toEqual({
  //     status: 400,
  //     message: 'Nonce is missing or has expired!',
  //     error: 'Nonce is missing or has expired!',
  //   });
  // });

  // it('Should login fail if wallet address is incorrect', async () => {
  //   const wallet = ethers.Wallet.createRandom();
  //   const incorrectWallet = ethers.Wallet.createRandom();
  //   let resp: request.Response;

  //   resp = await request(app.getHttpServer()).get(
  //     `/auth/nonce/${wallet.address}`,
  //   );

  //   await request(app.getHttpServer()).get(
  //     `/auth/nonce/${incorrectWallet.address}`,
  //   );
  //   expect(resp.status).toEqual(200);
  //   const nonce = resp.body.data?.nonce;
  //   expect(typeof nonce).toEqual('string');

  //   const signature = await wallet.signMessage('nonce');
  //   resp = await request(app.getHttpServer()).post('/auth/login').send({
  //     address: incorrectWallet.address,
  //     signature,
  //   });

  //   expect(resp.status).toEqual(400);
  //   expect(resp.body).toEqual({
  //     status: 400,
  //     message: 'Invalid signature!',
  //     error: 'Invalid signature!',
  //   });
  // });

  it('Should fail if update profile with referral code not found', async () => {
    console.log({ accessToken });
  });
});
