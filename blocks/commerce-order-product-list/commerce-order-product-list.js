import { events } from '@dropins/tools/event-bus.js';
import { render as orderRenderer } from '@dropins/storefront-order/render.js';
import { OrderProductList } from '@dropins/storefront-order/containers/OrderProductList.js';
import GiftOptions from '@dropins/storefront-cart/containers/GiftOptions.js';
import { render as CartProvider } from '@dropins/storefront-cart/render.js';
import { tryRenderAemAssetsImage } from '@dropins/tools/lib/aem/assets.js';

// Initialize
import '../../scripts/initializers/order.js';
import { getProductLink, rootLink } from '../../scripts/commerce.js';

export default async function decorate(block) {
  const createProductLink = (productData) => {
    if (!productData) {
      return rootLink('#');
    }
    const { product, productUrlKey } = productData;
    if (!product || !productUrlKey || !product.sku) {
      return rootLink('#');
    }
    return getProductLink(productUrlKey, product.sku);
  };
  await orderRenderer.render(OrderProductList, {
    withHeader: false,
    slots: {
      CartSummaryItemImage: (ctx) => {
        const { data, defaultImageProps } = ctx;
        const anchor = document.createElement('a');
        anchor.href = createProductLink(data);

        tryRenderAemAssetsImage(ctx, {
          alias: data.product.sku,
          imageProps: defaultImageProps,
          wrapper: anchor,

          params: {
            width: defaultImageProps.width,
            height: defaultImageProps.height,
          },
        });
      },
      Footer: (ctx) => {
        const giftOptions = document.createElement('div');

        CartProvider.render(GiftOptions, {
          item: ctx.item,
          view: 'product',
          dataSource: 'order',
          isEditable: false,
          slots: {
            SwatchImage: (swatchCtx) => {
              const { defaultImageProps, imageSwatchContext } = swatchCtx;
              tryRenderAemAssetsImage(swatchCtx, {
                alias: imageSwatchContext.label,
                imageProps: defaultImageProps,
                wrapper: document.createElement('span'),

                params: {
                  width: defaultImageProps.width,
                  height: defaultImageProps.height,
                },
              });
            },
          },
        })(giftOptions);

        ctx.appendChild(giftOptions);
      },
    },
    routeProductDetails: createProductLink,
  })(block);

  const paintSummary = () => {
    wrapItemsInCart(block);
    mergeOrderDetailsSummary(block);
  };
  paintSummary();
  events.on('order/data', () => {
    requestAnimationFrame(paintSummary);
  });
}

function wrapItemsInCart(block) {
  if (!(block instanceof HTMLElement)) return;
  if (!block.querySelector('.dropin-cart-item')) return;
  const count = block.querySelectorAll('.dropin-cart-item').length;
  const label = count === 1 ? '1 Item in Cart' : `${count} Items in Cart`;
  let details = block.querySelector(':scope > .order-confirmation__items-in-cart');
  if (details instanceof HTMLDetailsElement) {
    const summary = details.querySelector('.order-confirmation__items-in-cart-summary');
    if (summary) summary.textContent = label;
    return;
  }
  details = document.createElement('details');
  details.className = 'order-confirmation__items-in-cart';
  details.open = true;
  const summary = document.createElement('summary');
  summary.className = 'order-confirmation__items-in-cart-summary';
  summary.textContent = label;
  const body = document.createElement('div');
  body.className = 'order-confirmation__items-in-cart-body';
  while (block.firstChild) body.appendChild(block.firstChild);
  details.append(summary, body);
  block.appendChild(details);
}

function mergeOrderDetailsSummary(block) {
  if (document.querySelector('.order-details-summary')) return;
  const productWrapper = block.closest('.commerce-order-product-list-wrapper')
    || block.parentElement;
  const costBlock = document.querySelector('.commerce-order-cost-summary');
  const costWrapper = costBlock?.closest('.commerce-order-cost-summary-wrapper')
    || costBlock?.parentElement;
  if (!productWrapper || !costWrapper || costWrapper === productWrapper) return;
  const shell = document.createElement('div');
  shell.className = 'order-details-summary';
  costWrapper.before(shell);
  shell.append(costWrapper, productWrapper);
}
