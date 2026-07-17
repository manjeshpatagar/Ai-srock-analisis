import { join } from 'path';
import protobuf from 'protobufjs';

export class MarketDataDecoder {
  private feedResponseType?: protobuf.Type;

  async decode(buffer: Buffer) {
    const feedResponseType = await this.getFeedResponseType();
    const message = feedResponseType.decode(buffer);

    return feedResponseType.toObject(message, {
      longs: Number,
      enums: String,
      defaults: false,
      arrays: true,
      objects: true,
    });
  }

  private async getFeedResponseType() {
    if (!this.feedResponseType) {
      const protoPath = join(__dirname, '..', 'proto', 'MarketDataFeed.proto');
      const root = await protobuf.load(protoPath);
      this.feedResponseType = root.lookupType(
        'com.upstox.marketdatafeederv3udapi.rpc.proto.FeedResponse',
      );
    }

    return this.feedResponseType;
  }
}
