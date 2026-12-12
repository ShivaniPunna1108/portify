import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";

import "swiper/css";

export default function HeroSlider() {
  return (
    <Swiper
      modules={[Autoplay]}
      autoplay={{
        delay: 2500,
        disableOnInteraction: false,
      }}
      loop={true}
    >
      <SwiperSlide>
        <div className="slide-card">
          <h2>Developer Portfolio</h2>
          <p>Modern MERN stack showcase</p>
        </div>
      </SwiperSlide>

      <SwiperSlide>
        <div className="slide-card">
          <h2>Designer Portfolio</h2>
          <p>Creative and stylish layouts</p>
        </div>
      </SwiperSlide>

      <SwiperSlide>
        <div className="slide-card">
          <h2>Student Portfolio</h2>
          <p>Projects, skills and achievements</p>
        </div>
      </SwiperSlide>
    </Swiper>
  );
}