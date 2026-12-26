import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { OurProductsShowcase } from './components/OurProductsShowcase';
import { TrustSection } from './components/TrustSection';
import { AboutSection } from './components/AboutSection';
import { ProductCollection } from './components/ProductCollection';
import { WhyPetshop } from './components/WhyPetshop';
import { BenefitsGrid } from './components/BenefitsGrid';
import { DogFoodSection } from './components/DogFoodSection';
import { CatFoodSection } from './components/CatFoodSection';
import { Testimonials } from './components/Testimonials';
import { FaqSection } from './components/FaqSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { SearchModal } from './components/SearchModal';
import { FeedingCalculator } from './components/FeedingCalculator';
import { ProductModal } from './components/ProductModal';
import { WhatsAppButton } from './components/WhatsAppButton';
import { ScrollToTop } from './components/ScrollToTop';
import { PrivacyPolicyPage } from './components/PrivacyPolicyPage';
import { TermsAndConditionsPage } from './components/TermsAndConditionsPage';
import { BlogSection } from './components/BlogSection';
import { BlogListingPage } from './components/BlogListingPage';
import { BlogArticlePage } from './components/BlogArticlePage';
import { ProductItem, BlogPost } from './types';
import { BLOG_POSTS } from './data/blogData';
import { PRODUCTS } from './data/petshopData';
import { trackPageView } from './utils/analytics';

// Firebase & Auth imports
import { AuthProvider, useAuth } from './context/AuthContext';
import { fetchProducts, fetchBlogs, fetchWebsiteContent, mapAdminBlogToBlogPost } from './services/firestoreService';
import { FirestoreProduct, WebsiteContentSettings } from './types/admin';

// Admin CMS Components
import { AdminLoginPage } from './components/admin/AdminLoginPage';
import { AdminLayout } from './components/admin/AdminLayout';
import { DashboardHome } from './components/admin/DashboardHome';
import { ProductManagement } from './components/admin/ProductManagement';
import { ProductFormPage } from './components/admin/ProductFormPage';
import { CategoryManagement } from './components/admin/CategoryManagement';
import { BlogManagement } from './components/admin/BlogManagement';
import { TestimonialManagement } from './components/admin/TestimonialManagement';
import { WebsiteContentManagement } from './components/admin/WebsiteContentManagement';
import { AdminSettings } from './components/admin/AdminSettings';
import { OrdersManagement } from './components/admin/OrdersManagement';
import { CustomersManagement } from './components/admin/CustomersManagement';
import { ProductDetailsPage } from './components/ProductDetailsPage';

function AppContent() {
  const { isAdmin, loading: authLoading } = useAuth();

  const [currentPath, setCurrentPath] = useState<string>(() => {
    return window.location.pathname || '/';
  });
  const [activeSection, setActiveSection] = useState('hero');
  const [searchOpen, setSearchOpen] = useState(false);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [selectedBlog, setSelectedBlog] = useState<BlogPost | null>(null);

  // Dynamic Firestore state
  const [dynamicProducts, setDynamicProducts] = useState<FirestoreProduct[]>([]);
  const [dynamicBlogs, setDynamicBlogs] = useState<BlogPost[]>([]);
  const [websiteContent, setWebsiteContent] = useState<WebsiteContentSettings | undefined>(undefined);

  // Load Firestore products, blogs, and editable website content
  useEffect(() => {
    const loadDynamicData = async () => {
      try {
        const [prods, blogsData, content] = await Promise.all([
          fetchProducts(true),
          fetchBlogs(),
          fetchWebsiteContent(),
        ]);
        // Firestore may store stale/local image paths that break on the live site.
        // Fall back to the bundled local product image (matched by id or name),
        // and derive the pet-type label from petType so cat food is never
        // labelled as dog food.
        const isUsableImage = (src?: string) =>
          !!src && /^(https?:|data:|blob:|\/assets\/)/.test(src) && !src.includes('src/assets');
        const normalized = prods.map((p: any) => {
          const local = PRODUCTS.find(
            (lp: any) => lp.id === p.id || lp.name?.toLowerCase() === p.name?.toLowerCase()
          );
          return {
            ...local,
            ...p,
            packageImage: isUsableImage(p.packageImage) ? p.packageImage : local?.packageImage || p.packageImage,
            petImage: isUsableImage(p.petImage) ? p.petImage : local?.petImage || p.petImage,
            petTypeLabel:
              p.petType === 'cat'
                ? 'For Cats'
                : p.petType === 'dog'
                  ? 'For Dogs'
                  : p.petTypeLabel,
          };
        });
        setDynamicProducts(normalized);
        if (blogsData && blogsData.length > 0) {
          const published = blogsData
            .filter((b) => b.isPublished !== false)
            .map(mapAdminBlogToBlogPost);
          const normalizedBlogs = published.map((b: any) => {
            const local = BLOG_POSTS.find((lb: any) => lb.slug === b.slug || lb.id === b.id);
            const usable = b.image && /^(https?:|data:|blob:|\/assets\/)/.test(b.image) && !b.image.includes('src/assets');
            return { ...b, image: usable ? b.image : local?.image || b.image };
          });
          setDynamicBlogs(normalizedBlogs);
        }
        if (content) {
          setWebsiteContent(content);
        }
      } catch (e) {
        console.error('Error fetching dynamic Firestore data:', e);
      }
    };
    loadDynamicData();
  }, [currentPath]);

  // Sync route path changes via popstate
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Resolve current blog post from selected state or current URL pathname
  const allAvailableBlogs = dynamicBlogs.length > 0 ? dynamicBlogs : BLOG_POSTS;
  const activeBlogPost =
    selectedBlog ||
    allAvailableBlogs.find((b) => `/blog/${b.slug}` === currentPath) ||
    (currentPath.startsWith('/blog/') ? allAvailableBlogs[0] : null);

  // Google Analytics 4 tracking & document title
  useEffect(() => {
    let title = 'PETSHOP - Premium Natural Pet Food for Dogs & Cats';
    if (currentPath === '/admin/login') {
      title = 'Admin Login | PETSHOP';
    } else if (currentPath.startsWith('/admin')) {
      title = 'Admin Console | PETSHOP CMS';
    } else if (currentPath.startsWith('/product/')) {
      title = 'Product Formula Details | PETSHOP';
    } else if (currentPath === '/privacy-policy') {
      title = 'Privacy Policy | PETSHOP';
    } else if (currentPath === '/terms-and-conditions') {
      title = 'Terms & Conditions | PETSHOP';
    } else if (currentPath === '/blogs') {
      title = 'Pet Care Blog & Nutrition Guides | PETSHOP';
    } else if (currentPath.startsWith('/blog/') && activeBlogPost) {
      title = `${activeBlogPost.title} | PETSHOP Blog`;
    }

    document.title = title;
    trackPageView(currentPath, title);
  }, [currentPath, activeBlogPost]);

  // Track active landing section on scroll if on home route
  useEffect(() => {
    if (currentPath !== '/') return;

    const handleScroll = () => {
      const sections = [
        'hero',
        'our-products',
        'trust-achievements',
        'about',
        'dog-food',
        'cat-food',
        'products',
        'why-us',
        'benefits',
        'pet-care-blog',
        'testimonials',
        'faq',
        'contact',
      ];
      const scrollPos = window.scrollY + 200;

      for (const section of sections) {
        const el = document.getElementById(section);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPos >= top && scrollPos < top + height) {
            setActiveSection(section);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [currentPath]);

  // Unified navigation helper
  const handleNavigate = (path: string, sectionId?: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);

    if (path === '/' && sectionId) {
      setTimeout(() => {
        const cleanId = sectionId.startsWith('#') ? sectionId.slice(1) : sectionId;
        const el = document.getElementById(cleanId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 50);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // ==================== 1. ADMIN LOGIN VIEW ====================
  if (currentPath === '/admin/login') {
    if (!authLoading && isAdmin) {
      // If already signed in as administrator, automatically redirect to dashboard
      handleNavigate('/admin/dashboard');
      return null;
    }
    return <AdminLoginPage onNavigate={handleNavigate} />;
  }

  // ==================== 2. PROTECTED ADMIN DASHBOARD ROUTES ====================
  if (currentPath.startsWith('/admin')) {
    if (authLoading) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center">
          <div className="w-10 h-10 border-4 border-[#EE1630] border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs font-bold text-[#061B3A]">Validating administrator credentials...</p>
        </div>
      );
    }

    // Unauthenticated protection: redirect to /admin/login
    if (!isAdmin) {
      return <AdminLoginPage onNavigate={handleNavigate} />;
    }

    // Authenticated admin routing
    let adminContent = <DashboardHome onNavigate={handleNavigate} />;

    if (currentPath === '/admin/products') {
      adminContent = <ProductManagement onNavigate={handleNavigate} />;
    } else if (currentPath === '/admin/products/new') {
      adminContent = <ProductFormPage onNavigate={handleNavigate} />;
    } else if (currentPath.startsWith('/admin/products/edit/')) {
      const editId = currentPath.replace('/admin/products/edit/', '');
      adminContent = <ProductFormPage productId={editId} onNavigate={handleNavigate} />;
    } else if (currentPath === '/admin/categories') {
      adminContent = <CategoryManagement onNavigate={handleNavigate} />;
    } else if (currentPath === '/admin/orders') {
      adminContent = <OrdersManagement />;
    } else if (currentPath === '/admin/customers') {
      adminContent = <CustomersManagement />;
    } else if (currentPath === '/admin/testimonials') {
      adminContent = <TestimonialManagement />;
    } else if (currentPath === '/admin/blog') {
      adminContent = <BlogManagement />;
    } else if (currentPath === '/admin/content') {
      adminContent = <WebsiteContentManagement />;
    } else if (currentPath === '/admin/settings') {
      adminContent = <AdminSettings onNavigate={handleNavigate} />;
    }

    return (
      <AdminLayout currentPath={currentPath} onNavigate={handleNavigate}>
        {adminContent}
      </AdminLayout>
    );
  }

  // ==================== 3. DYNAMIC PRODUCT DETAILS PAGE (/product/:id) ====================
  if (currentPath.startsWith('/product/')) {
    const prodId = currentPath.replace('/product/', '');
    return (
      <div className="min-h-screen bg-[#FFFDF8] text-[#2B2B2B] font-sans antialiased">
        <Header
          activeSection={activeSection}
          currentPath={currentPath}
          onOpenSearch={() => setSearchOpen(true)}
          onNavigate={handleNavigate}
        />
        <ProductDetailsPage
          productId={prodId}
          onBackToHome={(sec) => handleNavigate('/', sec)}
          onNavigate={handleNavigate}
        />
        <Footer onNavigate={handleNavigate} />
        <WhatsAppButton />
        <ScrollToTop />
      </div>
    );
  }

  // ==================== 4. PUBLIC STOREFRONT WEBSITE ====================
  return (
    <div className="min-h-screen bg-[#FFFDF8] text-[#2B2B2B] font-sans selection:bg-[#F4C430] selection:text-[#2B2B2B] antialiased">
      {/* HEADER WITH TOP CONTACT BAR & DISCREET ADMIN LOGIN */}
      <Header
        activeSection={activeSection}
        currentPath={currentPath}
        onOpenSearch={() => setSearchOpen(true)}
        onNavigate={handleNavigate}
      />

      {/* ROUTING VIEW LOGIC */}
      {currentPath === '/privacy-policy' ? (
        <PrivacyPolicyPage
          onBackToHome={(sec) => handleNavigate('/', sec)}
          onNavigateTerms={() => handleNavigate('/terms-and-conditions')}
        />
      ) : currentPath === '/terms-and-conditions' ? (
        <TermsAndConditionsPage
          onBackToHome={(sec) => handleNavigate('/', sec)}
          onNavigatePrivacy={() => handleNavigate('/privacy-policy')}
        />
      ) : currentPath === '/blogs' ? (
        <BlogListingPage
          blogs={dynamicBlogs}
          onBackToHome={(sec) => handleNavigate('/', sec)}
          onSelectBlog={(blog) => {
            setSelectedBlog(blog);
            handleNavigate(`/blog/${blog.slug}`);
          }}
        />
      ) : currentPath.startsWith('/blog/') && activeBlogPost ? (
        <BlogArticlePage
          blog={activeBlogPost}
          onBackToBlogs={() => handleNavigate('/blogs')}
          onBackToHome={(sec) => handleNavigate('/', sec)}
          onSelectRelatedBlog={(blog) => {
            setSelectedBlog(blog);
            handleNavigate(`/blog/${blog.slug}`);
          }}
        />
      ) : (
        <>
          {/* HERO SECTION */}
          <HeroSection content={websiteContent} />

          {/* OUR PRODUCTS SHOWCASE */}
          <OurProductsShowcase onSelectProduct={(product) => setSelectedProduct(product)} />

          {/* SECTION 1: TRUST & ACHIEVEMENT */}
          <TrustSection />

          {/* SECTION 2: ABOUT PETSHOP */}
          <AboutSection content={websiteContent} />

          {/* PRODUCT COLLECTION (Dog & Cat Showcase - Dynamic from Firestore) */}
          <ProductCollection
            productsList={dynamicProducts}
            onSelectProduct={(product) => setSelectedProduct(product)}
          />

          {/* WHY PETSHOP (10 Pillars) */}
          <WhyPetshop />

          {/* BENEFITS GRID (4 Core Promises) */}
          <BenefitsGrid />

          {/* DOG FOOD SPOTLIGHT */}
          <DogFoodSection
            onOpenCalculator={() => setCalculatorOpen(true)}
          />

          {/* CAT FOOD SPOTLIGHT */}
          <CatFoodSection
            onOpenCalculator={() => setCalculatorOpen(true)}
          />

          {/* PET CARE BLOG SECTION */}
          <BlogSection
            blogs={dynamicBlogs}
            onSelectBlog={(blog) => {
              setSelectedBlog(blog);
              handleNavigate(`/blog/${blog.slug}`);
            }}
            onViewAllBlogs={() => handleNavigate('/blogs')}
          />

          {/* TESTIMONIALS */}
          <Testimonials />

          {/* FAQ */}
          <FaqSection />

          {/* CONTACT */}
          <ContactSection />
        </>
      )}

      {/* FOOTER */}
      <Footer onNavigate={handleNavigate} />

      {/* SEARCH OVERLAY (Connected to Firestore Products) */}
      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        productsList={dynamicProducts}
        onSelectProduct={(product) => setSelectedProduct(product)}
      />

      {/* FEEDING CALCULATOR MODAL */}
      <FeedingCalculator
        isOpen={calculatorOpen}
        onClose={() => setCalculatorOpen(false)}
      />

      {/* PRODUCT FORMULA MODAL */}
      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />

      {/* FLOATING WHATSAPP BUTTON */}
      <WhatsAppButton />

      {/* SCROLL TO TOP FLOATING BUTTON */}
      <ScrollToTop />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
